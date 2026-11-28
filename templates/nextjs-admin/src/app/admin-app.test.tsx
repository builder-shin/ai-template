// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { connectRealtime, type RealtimeOptions } from "@/providers/realtime";

vi.mock("@/providers/realtime", () => ({ connectRealtime: vi.fn() }));

const identity = {
  id: "u1",
  email: "admin@example.com",
  name: "관리자",
  locale: "ko",
  permissions: ["admin:access", "posts:read"],
};
let signedIn = false;
const stop = vi.fn();
const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
  const route = `${init?.method ?? "GET"} ${new URL(String(input), location.origin).pathname}`;
  if (route === "GET /bff/session")
    return signedIn
      ? Response.json(identity)
      : Response.json(
          { errors: [{ status: "401", code: "auth.unauthenticated" }] },
          { status: 401 },
        );
  if (route === "DELETE /bff/session") return new Response(null, { status: 204 });
  return new Response(JSON.stringify({ data: [], meta: { page: { total: 0 } } }), {
    headers: { "Content-Type": "application/vnd.api+json" },
  });
});

// admin-app은 모듈을 읽을 때 globalThis.fetch로 provider를 만든다.
vi.stubGlobal("fetch", fetch);
const { default: AdminApp } = await import("./admin-app");

beforeEach(() => {
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  vi.mocked(connectRealtime).mockReturnValue(stop);
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  localStorage.clear();
  history.replaceState(null, "", "/");
});

it("로그인 화면에서는 실시간 티켓을 요청하지 않는다", async () => {
  signedIn = false;
  render(<AdminApp realtimeUrl="http://realtime.test" />);
  // 부하가 큰 전체 검사에서도 기다리도록 넉넉히 둔다.
  await screen.findByRole("button", { name: "로그인" }, { timeout: 5000 });
  expect(location.pathname).toBe("/login");
  expect(connectRealtime).not.toHaveBeenCalled();
});

it("인증된 화면에서 연결하고, 세션이 끝나면 ra 로그아웃으로 store를 비우고 /login으로 간다", async () => {
  signedIn = true;
  localStorage.setItem("RaStore.posts.listParams", JSON.stringify({ perPage: 50 }));
  render(<AdminApp realtimeUrl="http://realtime.test" />);
  await waitFor(() => expect(connectRealtime).toHaveBeenCalledTimes(1), { timeout: 5000 });
  const options = vi.mocked(connectRealtime).mock.calls[0]![0] as RealtimeOptions;
  expect(options.url).toBe("http://realtime.test");
  // 인증·권한 확인이 끝나 목록을 읽은 뒤에 세션이 끝난다.
  await waitFor(
    () =>
      expect(fetch.mock.calls.some(([input]) => String(input).startsWith("/bff/api/posts"))).toBe(
        true,
      ),
    { timeout: 5000 },
  );
  fetch.mockClear();

  signedIn = false;
  options.onSessionEnded();
  await waitFor(() => expect(location.pathname).toBe("/login"), { timeout: 5000 });
  expect(localStorage.getItem("RaStore.posts.listParams")).toBeNull();
  await waitFor(() => expect(stop).toHaveBeenCalled());
  expect(
    fetch.mock.calls.map(([input, init]) => `${init?.method ?? "GET"} ${String(input)}`),
  ).toContain("DELETE /bff/session");
  expect(connectRealtime).toHaveBeenCalledTimes(1);
});
