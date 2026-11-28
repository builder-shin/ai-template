import { once } from "node:events";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import proxy from "../src/proxy";
import { sealSession, sessionCookieName, unsealSession } from "../src/lib/session/cookie";

let status = 200;
const attributes = () => ({
  accessToken: `access-${randomUUID()}`,
  refreshToken: `refresh-${randomUUID()}`,
  accessTokenExpiresAt: new Date(Date.now() + 300000).toISOString(),
  refreshTokenExpiresAt: new Date(Date.now() + 600000).toISOString(),
});
let issued = attributes();
const server = createServer(async (request, response) => {
  for await (const chunk of request) void chunk;
  response.statusCode = status;
  response.setHeader("Content-Type", "application/vnd.api+json");
  response.end(
    JSON.stringify(
      status === 200
        ? { data: { type: "sessions", id: randomUUID(), attributes: issued } }
        : {
            errors: [{ status: "401", code: "auth.token_invalid", title: "Unauthorized" }],
            meta: { traceId: "a".repeat(32) },
          },
    ),
  );
});
let base: string;
beforeAll(async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("테스트 포트를 얻지 못했다.");
  base = `http://127.0.0.1:${address.port}`;
});
beforeEach(() => {
  issued = attributes();
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("API_BASE_URL", `${base}/api/v1`);
  vi.stubEnv("APP_URL", "http://localhost:3001");
  vi.stubEnv("NEXT_PUBLIC_REALTIME_URL", base);
  vi.stubEnv("SESSION_SECRET", "x".repeat(32)); // betterleaks:allow 사유: 테스트 공개 키
});
afterEach(() => vi.unstubAllEnvs());
afterAll(
  () =>
    new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    ),
);

async function expiringRequest() {
  const cookie = await sealSession({
    ...attributes(),
    accessTokenExpiresAt: new Date(Date.now() + 1000).toISOString(),
  });
  return new NextRequest("http://localhost:3001/posts", {
    headers: { cookie: `${sessionCookieName()}=${cookie}; other=1` },
  });
}

it("만료가 가까우면 갱신한 쿠키를 요청과 응답에 함께 싣는다", async () => {
  status = 200;
  const result = await proxy(await expiringRequest());
  const cookie = result.cookies.get(sessionCookieName());
  expect(result.headers.get("x-middleware-request-cookie")).toContain(cookie!.value);
  expect((await unsealSession(cookie!.value))?.accessToken).toBe(issued.accessToken);
  expect(result.headers.get("cache-control")).toBe("no-store");
  expect(result.headers.get("location")).toBeNull();
});

it("갱신이 거절되면 요청과 응답에서 세션 쿠키를 지운다", async () => {
  status = 401;
  const result = await proxy(await expiringRequest());
  const cookie = result.cookies.get(sessionCookieName());
  expect(cookie?.value).toBe("");
  expect(cookie?.maxAge).toBe(0);
  expect(result.headers.get("x-middleware-request-cookie") ?? "").not.toContain(
    sessionCookieName(),
  );
  expect(result.headers.get("x-middleware-request-cookie")).toContain("other=1");
  expect(result.headers.get("location")).toBeNull();
});

it("갱신이 일시 오류면 쿠키를 남기고 그대로 통과한다", async () => {
  status = 503;
  const request = await expiringRequest();
  const before = request.cookies.get(sessionCookieName())?.value;
  const result = await proxy(request);
  expect(result.cookies.get(sessionCookieName())).toBeUndefined();
  expect(request.cookies.get(sessionCookieName())?.value).toBe(before);
  expect(result.headers.get("x-middleware-request-cookie")).toBeNull();
  expect(result.headers.get("location")).toBeNull();
});

it("읽을 수 없는 쿠키는 요청과 응답에서 지운다", async () => {
  const result = await proxy(
    new NextRequest("http://localhost:3001/posts", {
      headers: { cookie: `${sessionCookieName()}=broken` },
    }),
  );
  expect(result.cookies.get(sessionCookieName())?.maxAge).toBe(0);
  expect(result.headers.get("x-middleware-request-cookie") ?? "").not.toContain(
    sessionCookieName(),
  );
  expect(result.headers.get("location")).toBeNull();
});

it("세션이 없으면 리디렉션 없이 통과한다", async () => {
  const result = await proxy(new NextRequest("http://localhost:3001/posts"));
  expect(result.headers.get("location")).toBeNull();
  expect(result.headers.get("set-cookie")).toBeNull();
});
