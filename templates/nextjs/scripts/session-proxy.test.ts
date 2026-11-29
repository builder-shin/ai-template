import { appOrigin } from "../src/lib/app-config.mjs";
import { appSessionCookieName } from "../src/lib/app-config.mjs";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, inject, it, vi } from "vitest";
import proxy, { config } from "../src/proxy";
import { EXAMPLE_SESSION_SECRET } from "../src/lib/env";
import { sealSession, unsealSession } from "../src/lib/session/cookie";
import { loginPath, safeReturnTo } from "../src/lib/session/redirect";
import { login, mockClient } from "./test/session";

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("API_BASE_URL", `${inject("mockBaseUrl")}/api/v1`);
  vi.stubEnv("APP_URL", appOrigin("dev"));
  vi.stubEnv("NEXT_PUBLIC_REALTIME_URL", inject("mockBaseUrl"));
  vi.stubEnv("SESSION_SECRET", EXAMPLE_SESSION_SECRET);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

function request(path: string, cookie = "NEXT_LOCALE=ko", method = "GET") {
  return new NextRequest(`${appOrigin("dev")}${path}`, {
    headers: { Cookie: cookie, "Accept-Language": "ko", "Next-Action": "test-action" },
    method,
  });
}

describe("세션과 로케일 proxy 합성", () => {
  it.each(["GET", "POST"])(
    "(%s)의 대소문자가 섞인 로케일도 첫 요청에서 로그인으로 보낸다",
    async (method) => {
      for (const [path, target, returnTo] of [
        ["/EN/me?tab=profile", "/en/login", "/EN/me?tab=profile"],
        ["/Ko/my-posts/x", "/login", "/Ko/my-posts/x"],
        ["/%45N/me", "/en/login", "/EN/me"],
      ]) {
        const result = await proxy(request(path!, undefined, method));
        expect(result.status).toBe(303);
        const location = new URL(result.headers.get("location")!);
        expect(location.pathname).toBe(target);
        expect(location.searchParams.get("returnTo")).toBe(returnTo);
        expect(result.headers.get("x-middleware-rewrite")).toBeNull();
      }
    },
  );

  it("대문자 영어 returnTo도 영어 로그인으로 보내며 접두사 뒤 외부 경로를 거절한다", () => {
    expect(loginPath("/EN/me")).toBe("/en/login?returnTo=%2FEN%2Fme");
    expect(safeReturnTo("/EN//evil.example")).toBe("/");
    expect(safeReturnTo("/Ko/%2F%2Fevil.example")).toBe("/");
  });

  it.each(["/me", "/my-posts?page=2", "/en/me/security"])(
    "(%s)는 로그인과 안전한 returnTo로 보낸다",
    async (path) => {
      const result = await proxy(request(path));
      const location = new URL(result.headers.get("location")!);
      expect(result.status).toBe(303);
      expect(location.origin).toBe(appOrigin("dev"));
      expect(location.pathname).toBe(path.startsWith("/en") ? "/en/login" : "/login");
      expect(location.searchParams.get("returnTo")).toBe(path);
    },
  );

  it.each(["GET", "POST"])("(%s)의 인코딩된 보호 경로도 로그인으로 보낸다", async (method) => {
    for (const [path, canonical] of [
      ["/%6d%65", "/me"],
      ["/my%2dposts?page=2", "/my-posts?page=2"],
      ["/en/%6d%65/security", "/en/me/security"],
      ["/en//%6d%65/security", "/"],
    ]) {
      const result = await proxy(request(path!, undefined, method));
      expect(result.status).toBe(303);
      const location = new URL(result.headers.get("location")!);
      expect(location.searchParams.get("returnTo")).toBe(canonical);
      expect(location.pathname).toBe(path!.startsWith("/en") ? "/en/login" : "/login");
    }
  });

  it.each(
    ["/me/100%25", "/en/%6d%65/100%25", "/my-posts/a%25b"].flatMap((path) =>
      ["GET", "POST"].map((method) => [path, method] as const),
    ),
  )("유효한 퍼센트 경로 (%s)의 (%s)도 로그인으로 보낸다", async (path, method) => {
    const result = await proxy(request(path, undefined, method));
    expect(result.status).toBe(303);
    expect(new URL(result.headers.get("location")!).pathname).toBe(
      path.startsWith("/en/") ? "/en/login" : "/login",
    );
    expect(result.headers.get("x-middleware-rewrite")).toBeNull();
  });

  it.each(["GET", "POST"])(
    "(%s)의 경로 디코딩 오류도 로그인 검사를 통과하지 못한다",
    async (method) => {
      const result = await proxy(request("/me/%", undefined, method));
      expect(result.status).toBe(303);
      expect(new URL(result.headers.get("location")!).pathname).toBe("/login");
    },
  );

  it.each(["/x/../en/me?tab=profile#details", "/%2e%2e/en/me?tab=profile#details"])(
    "점 구간 (%s)를 정규화하고 쿼리와 hash는 보존한다",
    (path) => expect(safeReturnTo(path)).toBe("/en/me?tab=profile#details"),
  );

  it.each([
    "https://evil.example/x",
    "//evil.example",
    "/\\evil.example",
    "/%2fevil.example",
    "/%5cevil.example",
    "/%252fevil.example",
    "/\n/evil.example",
  ])("외부 또는 모호한 returnTo (%s)를 기본 경로로 바꾼다", (path) => {
    expect(safeReturnTo(path)).toBe("/");
  });
  it("정상 쿼리와 로케일 상대 경로를 유지한다", () => {
    expect(safeReturnTo("/en/my-posts?page=2&filter=published")).toBe(
      "/en/my-posts?page=2&filter=published",
    );
    expect(safeReturnTo("/me?next=https%3A%2F%2Fevil.example")).toBe(
      "/me?next=https%3A%2F%2Fevil.example",
    );
  });

  it("60초 이상 남은 세션은 갱신하지 않고 보호 페이지를 통과한다", async () => {
    const session = await login();
    const value = await sealSession(session);
    const result = await proxy(
      request("/me", `${appSessionCookieName("development")}=${value}; NEXT_LOCALE=ko`),
    );
    expect(result.headers.get("x-middleware-rewrite")).toBe(`${appOrigin("dev")}/ko/me`);
    expect(result.cookies.get(appSessionCookieName("development"))).toBeUndefined();
    expect((await mockClient(session.accessToken).GET("/me")).response.status).toBe(200);
  });

  it("남은 시간이 정확히 60초인 세션은 갱신하지 않는다", async () => {
    const now = Date.now();
    const session = {
      ...(await login()),
      accessTokenExpiresAt: new Date(now + 60000).toISOString(),
    };
    vi.spyOn(Date, "now").mockReturnValue(now);
    const result = await proxy(
      request("/me", `${appSessionCookieName("development")}=${await sealSession(session)}`),
    );
    expect(result.cookies.get(appSessionCookieName("development"))).toBeUndefined();
    expect((await mockClient(session.accessToken).GET("/me")).response.status).toBe(200);
  });

  it("POST 갱신이 응답·요청 쿠키와 next-intl 로케일을 함께 보존한다", async () => {
    const session = {
      ...(await login()),
      accessTokenExpiresAt: new Date(Date.now() + 59000).toISOString(),
    };
    const oldCookie = await sealSession(session);
    const result = await proxy(
      request(
        "/en/me",
        `${appSessionCookieName("development")}=${oldCookie}; NEXT_LOCALE=ko; unrelated=kept`,
        "POST",
      ),
    );
    const refreshedCookie = result.cookies.get(appSessionCookieName("development"));
    if (!refreshedCookie) throw new Error("갱신한 세션 쿠키가 없다.");
    const nextCookie = refreshedCookie.value;
    const renewed = await unsealSession(nextCookie);
    expect(renewed?.accessToken).not.toBe(session.accessToken);
    expect(renewed?.refreshToken).not.toBe(session.refreshToken);
    expect(result.headers.get("x-middleware-request-cookie")).toContain(
      `${appSessionCookieName("development")}=${nextCookie}`,
    );
    expect(result.headers.get("x-middleware-request-cookie")).toContain("unrelated=kept");
    expect(result.headers.get("x-middleware-request-x-next-intl-locale")).toBe("en");
    expect(result.headers.get("x-middleware-override-headers")?.split(",")).toContain("cookie");
    expect(result.cookies.get("NEXT_LOCALE")?.value).toBe("en");
    expect((await mockClient(renewed!.accessToken).GET("/me")).response.status).toBe(200);
  });

  it("별도 proxy 호출과 늦은 옛 쿠키도 같은 갱신 결과를 받는다", async () => {
    const session = {
      ...(await login()),
      accessTokenExpiresAt: new Date(Date.now() + 1000).toISOString(),
    };
    const cookie = `${appSessionCookieName("development")}=${await sealSession(session)}; NEXT_LOCALE=ko`;
    const results = await Promise.all(
      Array.from({ length: 6 }, () => proxy(request("/me", cookie))),
    );
    const late = await proxy(request("/me", cookie));
    const sessions = await Promise.all(
      [...results, late].map((response) => {
        const cookie = response.cookies.get(appSessionCookieName("development"));
        if (!cookie) throw new Error("갱신한 세션 쿠키가 없다.");
        return unsealSession(cookie.value);
      }),
    );
    expect(new Set(sessions.map((value) => value?.accessToken)).size).toBe(1);
    expect((await mockClient(sessions[0]!.accessToken).GET("/me")).response.status).toBe(200);
  });

  it("갱신이 거절되면 쿠키를 지우고 POST를 GET 로그인으로 보낸다", async () => {
    const session = {
      ...(await login()),
      accessTokenExpiresAt: new Date(Date.now() + 1000).toISOString(),
    };
    await mockClient(session.accessToken).DELETE("/sessions/current");
    const result = await proxy(
      request(
        "/en/me",
        `${appSessionCookieName("development")}=${await sealSession(session)}`,
        "POST",
      ),
    );
    expect(result.status).toBe(303);
    expect(new URL(result.headers.get("location")!).pathname).toBe("/en/login");
    expect(result.cookies.get(appSessionCookieName("development"))).toMatchObject({
      value: "",
      maxAge: 0,
      httpOnly: true,
      path: "/",
    });
  });

  it("갱신이 일시 오류면 로그인으로 보내지 않고 쿠키를 남긴다", async () => {
    const session = {
      ...(await login()),
      accessTokenExpiresAt: new Date(Date.now() + 1000).toISOString(),
    };
    // 닫힌 포트라 refresh가 네트워크 오류로 끝난다.
    vi.stubEnv("API_BASE_URL", "http://127.0.0.1:9/api/v1");
    const result = await proxy(
      request("/en/me", `${appSessionCookieName("development")}=${await sealSession(session)}`),
    );
    expect(result.headers.get("location")).toBeNull();
    expect(result.status).toBe(200);
    expect(result.cookies.get(appSessionCookieName("development"))).toBeUndefined();
    expect((await mockClient(session.accessToken).GET("/me")).response.status).toBe(200);
  });

  it("/en으로 시작하는 한국어 경로는 영어 로케일로 오인하지 않는다", async () => {
    const session = {
      ...(await login()),
      accessTokenExpiresAt: new Date(Date.now() + 1000).toISOString(),
    };
    await mockClient(session.accessToken).DELETE("/sessions/current");
    const result = await proxy(
      request("/enough", `${appSessionCookieName("development")}=${await sealSession(session)}`),
    );
    expect(new URL(result.headers.get("location")!).pathname).toBe("/login");
  });

  it("변조 쿠키는 보호 경로에서 지우고 공개 경로에서는 페이지를 유지한다", async () => {
    const protectedResponse = await proxy(
      request("/me", `${appSessionCookieName("development")}=broken`),
    );
    expect(protectedResponse.status).toBe(303);
    expect(protectedResponse.cookies.get(appSessionCookieName("development"))?.maxAge).toBe(0);
    const publicResponse = await proxy(
      request("/", `${appSessionCookieName("development")}=broken`),
    );
    expect(publicResponse.headers.get("location")).toBeNull();
    expect(publicResponse.cookies.get(appSessionCookieName("development"))?.maxAge).toBe(0);
  });

  it("matcher는 페이지 Server Action POST를 포함하고 쿠키 정리 route를 제외한다", () => {
    const matcher = new RegExp(`^${config.matcher[0]}$`);
    for (const path of ["/me", "/en/me", "/my-posts", "/me/a.b", "/en/%6d%65/a.b"])
      expect(matcher.test(path)).toBe(true);
    expect(matcher.test("/session/clear")).toBe(false);
    expect(matcher.test("/icon.svg")).toBe(false);
  });
});
