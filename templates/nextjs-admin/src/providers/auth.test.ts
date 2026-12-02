import { HttpError } from "ra-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createAuthProvider } from "./auth";
import type { AdminIdentity } from "./identity";
import { defineResource } from "./resource";

const posts = defineResource({
  name: "posts",
  sort: [],
  filters: {},
  writable: [],
  access: { list: ["admin:access"], create: ["admin:access", "posts:create"] },
});

const admin: AdminIdentity = {
  id: "u1",
  email: "admin@example.com",
  name: "관리자",
  locale: "ko",
  permissions: ["admin:access", "posts:create"],
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const failure = (status: number, code: string) => json(status, { errors: [{ code }] });

function setup(respond: (method: string) => Response, locale = "ko") {
  // 실제 fetch처럼 네트워크 오류는 거절로 돌려준다.
  const fetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) =>
    respond(init?.method ?? "GET"),
  );
  const provider = createAuthProvider({
    declarations: [posts],
    locale: () => locale,
    fetch: fetch as typeof globalThis.fetch,
  });
  return { provider, fetch };
}

describe("authProvider", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("로그인은 이메일로 /bff/session에 보내고 관리 권한이 없으면 auth.noAdminAccess로 실패한다", async () => {
    const { provider, fetch } = setup(() => json(200, admin), "en");
    await provider.login({ username: "admin@example.com", password: "pw" });
    const [input, init] = fetch.mock.calls[0]!;
    expect(String(input)).toBe("/bff/session");
    expect(init?.method).toBe("POST");
    expect(init?.credentials).toBe("same-origin");
    expect(new Headers(init?.headers).get("Accept-Language")).toBe("en");
    expect(JSON.parse(String(init?.body))).toEqual({
      email: "admin@example.com",
      password: "pw",
    });

    const denied = setup(() => failure(403, "permission.denied")).provider;
    await expect(denied.login({ username: "member@example.com", password: "pw" })).rejects.toThrow(
      "auth.noAdminAccess",
    );
    const deactivated = setup(() => failure(403, "auth.account_deactivated")).provider;
    await expect(
      deactivated.login({ username: "old@example.com", password: "pw" }),
    ).rejects.toThrow("errors.auth.account_deactivated");
    const invalid = setup(() => failure(401, "auth.invalid_credentials")).provider;
    await expect(invalid.login({ username: "a@example.com", password: "x" })).rejects.toThrow(
      "errors.auth.invalid_credentials",
    );
  });

  it("출처 거절 403은 auth.originMismatch로, 관리 권한 거절 403은 auth.noAdminAccess로 바꾼다", async () => {
    const origin = setup(
      () =>
        new Response(JSON.stringify({ errors: [{ code: "permission.denied" }] }), {
          status: 403,
          headers: { "Content-Type": "application/json", "X-Bff-Reason": "origin" },
        }),
    ).provider;
    await expect(origin.login({ username: "admin@example.com", password: "pw" })).rejects.toThrow(
      "auth.originMismatch",
    );
    const denied = setup(() => failure(403, "permission.denied")).provider;
    await expect(denied.login({ username: "member@example.com", password: "pw" })).rejects.toThrow(
      "auth.noAdminAccess",
    );
  });

  it("canAccess는 admin:access와 선언한 권한 코드를 모두 요구한다", async () => {
    const access = async (
      permissions: AdminIdentity["permissions"],
      action: string,
      resource = "posts",
    ) =>
      setup(() => json(200, { ...admin, permissions })).provider.canAccess!({ resource, action });
    expect(await access(["admin:access", "posts:create"], "create")).toBe(true);
    expect(await access(["posts:create"], "create")).toBe(false);
    expect(await access(["admin:access"], "create")).toBe(false);
    expect(await access(["admin:access", "posts:create"], "clone")).toBe(false);
    expect(await access(["admin:access", "posts:create"], "list", "comments")).toBe(false);
  });

  it("checkAuth 뒤 canAccess·getIdentity는 다시 요청하지 않는다", async () => {
    const { provider, fetch } = setup(() => json(200, admin));
    await provider.checkAuth({});
    expect(await provider.canAccess!({ resource: "posts", action: "list" })).toBe(true);
    expect(await provider.getIdentity!()).toEqual({
      id: "u1",
      fullName: "관리자",
      email: "admin@example.com",
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("checkError는 401이면 기억한 사용자를 지우고 거절하고 403은 통과시킨다", async () => {
    const { provider, fetch } = setup(() => json(200, admin));
    await provider.checkAuth({});
    await expect(provider.checkError(new HttpError("forbidden", 403))).resolves.toBeUndefined();
    await provider.canAccess!({ resource: "posts", action: "list" });
    expect(fetch).toHaveBeenCalledTimes(1);

    await expect(provider.checkError(new HttpError("expired", 401))).rejects.toThrow("expired");
    await provider.canAccess!({ resource: "posts", action: "list" });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("checkAuth는 세션이 없으면 거절하고 로그아웃은 세션을 지운다", async () => {
    const anonymous = setup(() => failure(401, "auth.unauthenticated")).provider;
    await expect(anonymous.checkAuth({})).rejects.toMatchObject({
      message: "errors.auth.unauthenticated",
      status: 401,
    });
    expect(await anonymous.canAccess!({ resource: "posts", action: "list" })).toBe(false);

    const { provider, fetch } = setup((method) =>
      method === "DELETE" ? new Response(null, { status: 204 }) : json(200, admin),
    );
    await provider.checkAuth({});
    await provider.logout({});
    expect(fetch.mock.calls[1]![1]?.method).toBe("DELETE");
    await provider.getIdentity!();
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("checkAuth는 권한을 잃으면(403) 거절해 ra가 로그아웃시킨다", async () => {
    const { provider } = setup(() => failure(403, "permission.denied"));
    await expect(provider.checkAuth({})).rejects.toMatchObject({
      message: "errors.permission.denied",
      status: 403,
    });
  });

  it.each([
    ["503", () => failure(503, "service.unavailable")],
    [
      "네트워크 오류",
      () => {
        throw new TypeError("Failed to fetch");
      },
    ],
  ])("checkAuth는 %s이면 거절하지 않아 로그아웃하지 않는다", async (_name, outage) => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    let down = true;
    const { provider, fetch } = setup((method) => {
      if (method !== "GET") throw new Error(`unexpected ${method}`);
      return down ? outage() : json(200, admin);
    });
    // ra-core useCheckAuth는 거절할 때만 logout()을 부른다.
    await expect(provider.checkAuth({})).resolves.toBeUndefined();
    expect(await provider.canAccess!({ resource: "posts", action: "list" })).toBe(false);
    down = false;
    await provider.checkAuth({});
    expect(await provider.canAccess!({ resource: "posts", action: "list" })).toBe(true);
    expect(fetch.mock.calls.every(([, init]) => init?.method === "GET")).toBe(true);
  });

  it("checkAuth는 503이면 로그아웃하지 않는다", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    let down = false;
    const { provider, fetch } = setup(() =>
      down ? failure(503, "service.unavailable") : json(200, admin),
    );
    await provider.checkAuth({});
    down = true;
    // 중단 중에는 기억한 사용자를 유지해 canAccess가 /access-denied로 보내지 않는다.
    await expect(provider.checkAuth({})).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(await provider.canAccess!({ resource: "posts", action: "create" })).toBe(true);
    expect(await provider.getIdentity!()).toEqual({
      id: "u1",
      fullName: "관리자",
      email: "admin@example.com",
    });
    // 중단 중에는 기억하지 않아 canAccess·getIdentity도 다시 읽는다.
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it("invalidate 뒤 canAccess는 /bff/session을 다시 읽는다", async () => {
    let permissions: AdminIdentity["permissions"] = ["admin:access", "posts:create"];
    const { provider, fetch } = setup(() => json(200, { ...admin, permissions }));
    expect(await provider.canAccess!({ resource: "posts", action: "create" })).toBe(true);
    permissions = ["admin:access"];
    expect(await provider.canAccess!({ resource: "posts", action: "create" })).toBe(true);
    provider.invalidate();
    expect(await provider.canAccess!({ resource: "posts", action: "create" })).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(String(fetch.mock.calls[1]![0])).toBe("/bff/session");
  });

  it("invalidate 뒤 다시 읽기가 중단되면 직전 사용자로 canAccess·checkAuth를 통과하고 401이면 거절한다", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    let status = 200;
    const { provider } = setup(() =>
      status === 200 ? json(200, admin) : failure(status, "service.unavailable"),
    );
    expect(await provider.canAccess!({ resource: "posts", action: "create" })).toBe(true);
    status = 503;
    // me.updated가 /me 중단 중에 와도 현재 화면을 /access-denied로 보내지 않는다.
    provider.invalidate();
    expect(await provider.canAccess!({ resource: "posts", action: "create" })).toBe(true);
    provider.invalidate();
    await expect(provider.checkAuth({})).resolves.toBeUndefined();
    expect(await provider.getIdentity!()).toEqual({
      id: "u1",
      fullName: "관리자",
      email: "admin@example.com",
    });
    status = 401;
    provider.invalidate();
    expect(await provider.canAccess!({ resource: "posts", action: "create" })).toBe(false);
    await expect(provider.checkAuth({})).rejects.toMatchObject({ status: 401 });
  });

  it("invalidate 뒤 중단 중에 동시에 부른 canAccess·checkAuth도 모두 직전 사용자로 통과한다", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    let status = 200;
    const { provider } = setup(() =>
      status === 200 ? json(200, admin) : failure(status, "service.unavailable"),
    );
    expect(await provider.canAccess!({ resource: "posts", action: "create" })).toBe(true);
    status = 503;
    provider.invalidate();
    // ra의 invalidateQueries(["auth"])·useCanAccessResources는 같은 틱에 여러 canAccess를 부른다.
    const can = () => provider.canAccess!({ resource: "posts", action: "create" });
    expect(await Promise.all([can(), can(), provider.checkAuth({}), can()])).toEqual([
      true,
      true,
      undefined,
      true,
    ]);
    // 거절된 읽기가 기억되어 남지 않는다.
    expect(await can()).toBe(true);
  });

  it.each([
    ["401", () => failure(401, "auth.unauthenticated")],
    ["403", () => failure(403, "permission.denied")],
    ["권한이 줄어든 200", () => json(200, { ...admin, permissions: ["admin:access"] })],
  ])(
    "checkAuth가 503으로 먼저 끝나도 그 전에 시작한 읽기의 늦은 %s 응답을 다음 canAccess가 따른다",
    async (_name, late) => {
      vi.spyOn(console, "warn").mockImplementation(() => {});
      const pending: ((response: Response) => void)[] = [];
      let mode: "ok" | "defer" | "late" = "ok";
      const fetch = vi.fn(async () =>
        mode === "ok"
          ? json(200, admin)
          : mode === "late"
            ? late()
            : new Promise<Response>((resolve) => pending.push(resolve)),
      );
      const raced = createAuthProvider({
        declarations: [posts],
        locale: () => "ko",
        fetch: fetch as typeof globalThis.fetch,
      });
      const can = () => raced.canAccess!({ resource: "posts", action: "create" });
      expect(await can()).toBe(true);
      mode = "defer";
      raced.invalidate();
      // me.updated의 canAccess가 읽기 #1, 화면 이동의 checkAuth가 읽기 #2를 시작한다.
      const first = can();
      const checked = raced.checkAuth({});
      await vi.waitFor(() => expect(pending).toHaveLength(2));
      pending[1]!(failure(503, "service.unavailable"));
      await expect(checked).resolves.toBeUndefined();
      pending[0]!(late());
      await first;
      mode = "late";
      expect(await can()).toBe(false);
    },
  );

  it.each<[string, Response | "logout", Response, boolean]>([
    ["성공 뒤 늦은 401", json(200, admin), failure(401, "auth.unauthenticated"), true],
    ["성공 뒤 늦은 403", json(200, admin), failure(403, "permission.denied"), true],
    [
      "권한 축소 뒤 늦은 옛 200",
      json(200, { ...admin, permissions: ["admin:access"] }),
      json(200, admin),
      false,
    ],
    [
      "중단 뒤 늦은 401",
      failure(503, "service.unavailable"),
      failure(401, "auth.unauthenticated"),
      false,
    ],
    ["로그아웃 뒤 늦은 옛 200", "logout", json(200, admin), false],
  ])(
    "늦게 끝난 옛 읽기는 더 새 읽기가 정한 사용자만 덮지 않는다(%s)",
    async (_name, newer, older, allowed) => {
      const pending: ((response: Response) => void)[] = [];
      let down = false;
      const fetch = vi.fn(async (_input: unknown, init?: RequestInit) =>
        init?.method === "DELETE"
          ? json(200, {})
          : down
            ? failure(503, "service.unavailable")
            : new Promise<Response>((resolve) => pending.push(resolve)),
      );
      const raced = createAuthProvider({
        declarations: [posts],
        locale: () => "ko",
        fetch: fetch as typeof globalThis.fetch,
      });
      const can = () => raced.canAccess!({ resource: "posts", action: "create" });
      const warm = can();
      await vi.waitFor(() => expect(pending).toHaveLength(1));
      pending[0]!(json(200, admin));
      expect(await warm).toBe(true);
      // 읽기 #1이 끝나기 전에 me.updated가 와서 읽기 #2를 시작하거나, 로그아웃이 사용자를 지운다.
      raced.invalidate();
      const first = can();
      if (newer === "logout") {
        await vi.waitFor(() => expect(pending).toHaveLength(2));
        await raced.logout({});
      } else {
        raced.invalidate();
        const second = can();
        await vi.waitFor(() => expect(pending).toHaveLength(3));
        pending[2]!(newer);
        await second;
      }
      pending[1]!(older);
      await first;
      // 다음 다시 읽기가 중단되면 기억한 사용자로 판단한다.
      down = true;
      raced.invalidate();
      expect(await can()).toBe(allowed);
    },
  );

  it("로그아웃은 DELETE가 네트워크 오류여도 사용자를 지우고 성공한다", async () => {
    const { provider, fetch } = setup((method) => {
      if (method === "DELETE") throw new TypeError("Failed to fetch");
      return json(200, admin);
    });
    await provider.checkAuth({});
    await expect(provider.logout({})).resolves.toBeUndefined();
    await provider.getIdentity!();
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("getIdentity는 이름이 없으면 이메일을 fullName으로 쓴다", async () => {
    const { provider } = setup(() => json(200, { ...admin, name: null }));
    expect(await provider.getIdentity!()).toEqual({
      id: "u1",
      fullName: "admin@example.com",
      email: "admin@example.com",
    });
  });

  it("login은 email과 username 중 있는 값을 보낸다", async () => {
    const { provider, fetch } = setup(() => json(200, admin));
    await provider.login({ email: "mail@example.com", password: "pw" });
    await provider.login({ username: "name@example.com", password: "pw" });
    const emails = fetch.mock.calls.map(([, init]) => JSON.parse(String(init?.body)).email);
    expect(emails).toEqual(["mail@example.com", "name@example.com"]);
  });

  it("login 네트워크 오류는 ra.notification.http_error다", async () => {
    const { provider } = setup(() => {
      throw new TypeError("Failed to fetch");
    });
    const error = await provider.login({ email: "a@example.com", password: "pw" }).catch((e) => e);
    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({ message: "ra.notification.http_error", status: 0 });
  });
});
