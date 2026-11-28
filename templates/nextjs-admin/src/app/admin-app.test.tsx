// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import type { RealtimeOptions } from "@/providers/realtime";

const { connectRealtime } = vi.hoisted(() => ({ connectRealtime: vi.fn() }));
vi.mock("@/providers/realtime", () => ({ connectRealtime }));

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

// admin-app은 모듈 수준 provider·queryClient를 둔다. 시험마다 새로 읽어 인증 캐시를 나누지 않는다.
async function renderApp() {
  vi.resetModules();
  const { default: AdminApp } = await import("./admin-app");
  render(<AdminApp realtimeUrl="http://realtime.test" />);
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetch);
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  connectRealtime.mockReturnValue(stop);
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  history.replaceState(null, "", "/");
});

it("로그인 화면에서는 실시간 티켓을 요청하지 않는다", async () => {
  signedIn = false;
  await renderApp();
  await screen.findByRole("button", { name: "로그인" });
  expect(location.pathname).toBe("/login");
  expect(connectRealtime).not.toHaveBeenCalled();
});

it("인증된 화면에서 연결하고, 세션이 끝나면 ra 로그아웃으로 store를 비우고 /login으로 간다", async () => {
  signedIn = true;
  localStorage.setItem("RaStore.posts.listParams", JSON.stringify({ perPage: 50 }));
  await renderApp();
  await waitFor(() => expect(connectRealtime).toHaveBeenCalledTimes(1));
  const options = connectRealtime.mock.calls[0]![0] as RealtimeOptions;
  expect(options.url).toBe("http://realtime.test");
  // 인증·권한 확인이 끝나 목록을 읽은 뒤에 세션이 끝난다.
  await waitFor(() =>
    expect(fetch.mock.calls.some(([input]) => String(input).startsWith("/bff/api/posts"))).toBe(
      true,
    ),
  );
  fetch.mockClear();

  signedIn = false;
  options.onSessionEnded();
  await waitFor(() => expect(location.pathname).toBe("/login"));
  expect(localStorage.getItem("RaStore.posts.listParams")).toBeNull();
  await waitFor(() => expect(stop).toHaveBeenCalled());
  expect(
    fetch.mock.calls.map(([input, init]) => `${init?.method ?? "GET"} ${String(input)}`),
  ).toContain("DELETE /bff/session");
  expect(connectRealtime).toHaveBeenCalledTimes(1);
});
