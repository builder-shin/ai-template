import "server-only";
import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { EXAMPLE_SESSION_SECRET } from "../env";
import { RefreshRejectedError, refreshSession, refreshTimeoutMs } from "./refresh";

const api = "http://127.0.0.1:9/api/v1";
const reply = (status: number) =>
  new Response(JSON.stringify({ errors: [{ status: String(status), code: "x", title: "x" }] }), {
    status,
    headers: { "Content-Type": "application/vnd.api+json" },
  });

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("API_BASE_URL", api);
  vi.stubEnv("APP_URL", "http://localhost:3000");
  vi.stubEnv("NEXT_PUBLIC_REALTIME_URL", "http://127.0.0.1:9");
  vi.stubEnv("SESSION_SECRET", EXAMPLE_SESSION_SECRET);
  // 기록 줄은 이 시험의 관심사가 아니다.
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("백엔드가 401이면 RefreshRejectedError로 거절한다", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => reply(401)),
  );
  const error = await refreshSession(`refresh-${randomUUID()}`, "ko").catch((e: unknown) => e);
  expect(error).toBeInstanceOf(RefreshRejectedError);
  expect((error as RefreshRejectedError).status).toBe(401);
});

it("503과 네트워크 오류는 RefreshRejectedError가 아니다", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => reply(503)),
  );
  const unavailable = await refreshSession(`refresh-${randomUUID()}`, "ko").catch((e) => e);
  expect(unavailable).not.toBeInstanceOf(RefreshRejectedError);
  expect(unavailable).toMatchObject({ status: 503 });

  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new TypeError("fetch failed");
    }),
  );
  const offline = await refreshSession(`refresh-${randomUUID()}`, "ko").catch((e) => e);
  expect(offline).not.toBeInstanceOf(RefreshRejectedError);
  expect(offline).toMatchObject({ status: 0 });
});

it("10초 안에 답이 없으면 요청을 끊고 일시 오류로 거절한다", async () => {
  // Vitest 가짜 타이머는 AbortSignal.timeout을 대신하지 않으므로 만든 신호를 직접 끊는다.
  const controller = new AbortController();
  const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
  let sent: Request | undefined;
  vi.stubGlobal(
    "fetch",
    vi.fn(
      (request: Request) =>
        new Promise<Response>((_, reject) => {
          sent = request;
          request.signal.addEventListener("abort", () => reject(request.signal.reason));
        }),
    ),
  );
  const result = refreshSession(`refresh-${randomUUID()}`, "ko").catch((e: unknown) => e);
  await vi.waitFor(() => expect(sent).toBeDefined());
  expect(timeout).toHaveBeenCalledWith(refreshTimeoutMs);
  expect(refreshTimeoutMs).toBe(10000);
  controller.abort(new DOMException("시간 초과", "TimeoutError"));
  const error = await result;
  expect(sent!.signal.aborted).toBe(true);
  expect(error).not.toBeInstanceOf(RefreshRejectedError);
  expect(error).toMatchObject({ status: 0 });
});
