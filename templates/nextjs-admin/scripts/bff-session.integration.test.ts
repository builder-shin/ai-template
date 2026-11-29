import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, inject, it, vi } from "vitest";
import { createSession, currentSession, deleteSession } from "../src/bff/session";
import { EXAMPLE_SESSION_SECRET } from "../src/lib/env";
import { sessionCookieName, unsealSession } from "../src/lib/session/cookie";
import { memberFixture, partialAdminFixture } from "./test/admin-fixture";
import { mockClient } from "./test/session";

const app = "http://localhost:3001";
const origin = () => inject("mockBaseUrl");
const admin = { email: "admin@example.com", password: "admin-password" }; // betterleaks:allow 사유: 목 시드 관리자

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("API_BASE_URL", `${origin()}/api/v1`);
  vi.stubEnv("APP_URL", app);
  vi.stubEnv("NEXT_PUBLIC_REALTIME_URL", origin());
  vi.stubEnv("SESSION_SECRET", EXAMPLE_SESSION_SECRET);
});
afterEach(() => vi.unstubAllEnvs());

function request(
  method: string,
  { origin = app, body, cookie }: { origin?: string; body?: unknown; cookie?: string } = {},
) {
  const headers = new Headers({ "accept-language": "ko", origin });
  if (cookie) headers.set("cookie", `${sessionCookieName()}=${cookie}`);
  if (body !== undefined) headers.set("content-type", "application/json");
  return new NextRequest(`${app}/bff/session`, {
    method,
    headers,
    // 문자열은 깨진 JSON을 그대로 보낸다.
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
}
const codes = async (response: Response) =>
  ((await response.json()) as { errors: { code: string }[] }).errors.map((error) => error.code);
const sessionCount = async (client: ReturnType<typeof mockClient>) =>
  (await client.GET("/sessions")).data!.data.length;
async function loginCookie() {
  const response = await createSession(request("POST", { body: admin }));
  return response.cookies.get(sessionCookieName())!.value;
}

it("관리자는 로그인하면 httpOnly 쿠키와 토큰 없는 사용자 정보를 받는다", async () => {
  const response = await createSession(request("POST", { body: admin }));
  expect(response.status).toBe(200);
  const text = await response.text();
  const identity = JSON.parse(text) as Record<string, unknown>;
  expect(Object.keys(identity).sort()).toEqual(["email", "id", "locale", "name", "permissions"]);
  expect(identity.permissions).toContain("admin:access");
  const header = response.headers.get("set-cookie")!;
  for (const part of ["admin-session=", "HttpOnly", "SameSite=lax", "Path=/"])
    expect(header).toContain(part);
  const session = await unsealSession(response.cookies.get(sessionCookieName())!.value);
  expect(session).not.toBeNull();
  expect(text).not.toContain(session!.accessToken);
  expect(text).not.toContain(session!.refreshToken);

  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("SESSION_SECRET", "production-test-session-secret-32-bytes"); // betterleaks:allow 사유: 운영 모드 테스트 키
  const production = await createSession(request("POST", { body: admin }));
  expect(production.status).toBe(200);
  const secure = production.headers.get("set-cookie")!;
  expect(secure).toContain("__Host-admin-session=");
  expect(secure).toContain("Secure");
});

it("admin:access가 없으면 발급 세션을 폐기하고 쿠키를 쓰지 않는다", async () => {
  const { account, owner } = await memberFixture(origin());
  const before = await sessionCount(owner.client);
  const response = await createSession(
    request("POST", { body: { email: account.email, password: account.password } }),
  );
  expect(response.status).toBe(403);
  expect(await codes(response)).toEqual(["permission.denied"]);
  expect(response.headers.get("set-cookie")).toBeNull();
  expect(await sessionCount(owner.client)).toBe(before);
});

it("GET은 현재 사용자를, 쿠키가 없으면 401을 준다", async () => {
  const current = await currentSession(request("GET", { cookie: await loginCookie() }));
  expect(current.status).toBe(200);
  expect(await current.json()).toMatchObject({ email: admin.email });

  const anonymous = await currentSession(request("GET"));
  expect(anonymous.status).toBe(401);
  expect(await codes(anonymous)).toEqual(["auth.unauthenticated"]);
});

it("DELETE는 백엔드 세션을 끝내고 쿠키를 지운다", async () => {
  const cookie = await loginCookie();
  const { accessToken } = (await unsealSession(cookie))!;
  const response = await deleteSession(request("DELETE", { cookie }));
  expect(response.status).toBe(204);
  expect(response.cookies.get(sessionCookieName())).toMatchObject({ value: "", maxAge: 0 });
  await expect(mockClient(accessToken).GET("/me")).rejects.toMatchObject({ status: 401 });
});

it("Origin이 다르면 로그인·로그아웃을 403으로 막는다", async () => {
  // 공유 목 서버에서 다른 시험 파일도 시드 관리자로 로그인·로그아웃하므로 이 시험만 쓰는 관리자로 센다.
  const { account, owner } = await partialAdminFixture(origin());
  const body = { email: account.email, password: account.password };
  const before = await sessionCount(owner.client);
  const login = await createSession(request("POST", { origin: "http://evil.test", body }));
  expect(login.status).toBe(403);
  expect(await codes(login)).toEqual(["permission.denied"]);
  expect(await sessionCount(owner.client)).toBe(before);

  const cookie = (await createSession(request("POST", { body }))).cookies.get(
    sessionCookieName(),
  )!.value;
  const logout = await deleteSession(request("DELETE", { origin: "http://evil.test", cookie }));
  expect(logout.status).toBe(403);
  expect((await currentSession(request("GET", { cookie }))).status).toBe(200);
});

it("다른 출처의 상태 변경 요청은 X-Bff-Reason: origin을 단다", async () => {
  const login = await createSession(request("POST", { origin: "http://evil.test", body: admin }));
  const logout = await deleteSession(request("DELETE", { origin: "http://evil.test" }));
  for (const response of [login, logout]) {
    expect(response.status).toBe(403);
    expect(response.headers.get("x-bff-reason")).toBe("origin");
  }
});

it("관리 권한 없는 로그인 403에는 X-Bff-Reason이 없다", async () => {
  const { account } = await memberFixture(origin());
  const response = await createSession(
    request("POST", { body: { email: account.email, password: account.password } }),
  );
  expect(response.status).toBe(403);
  expect(response.headers.get("x-bff-reason")).toBeNull();
});

it("잘못된 비밀번호는 401 auth.invalid_credentials를 그대로 준다", async () => {
  const { account } = await memberFixture(origin());
  const response = await createSession(
    request("POST", { body: { email: account.email, password: "wrong-password" } }), // betterleaks:allow 사유: 틀린 비밀번호 테스트
  );
  expect(response.status).toBe(401);
  expect(await codes(response)).toEqual(["auth.invalid_credentials"]);
  expect(response.headers.get("set-cookie")).toBeNull();
});

it("본문이 틀리면 400 jsonapi.invalid_document다", async () => {
  for (const body of [{ email: admin.email }, { email: "", password: "x" }, "{not-json"]) {
    const response = await createSession(request("POST", { body }));
    expect(response.status).toBe(400);
    expect(await codes(response)).toEqual(["jsonapi.invalid_document"]);
  }
});

it("백엔드에 닿지 못하면 503 service.unavailable이다", async () => {
  const cookie = await loginCookie();
  vi.stubEnv("API_BASE_URL", "http://127.0.0.1:1/api/v1");
  for (const response of [
    await createSession(request("POST", { body: admin })),
    await currentSession(request("GET", { cookie })),
  ]) {
    expect(response.status).toBe(503);
    expect(await codes(response)).toEqual(["service.unavailable"]);
  }
});
