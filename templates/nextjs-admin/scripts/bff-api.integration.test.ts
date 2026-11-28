import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, inject, it, vi } from "vitest";
import { handleApi } from "../src/bff/api";
import { EXAMPLE_SESSION_SECRET } from "../src/lib/env";
import { sealSession, sessionCookieName } from "../src/lib/session/cookie";
import { login, mockClient } from "./test/session";

const app = "http://localhost:3001";
let tokens: Awaited<ReturnType<typeof login>>;
beforeEach(async () => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("API_BASE_URL", `${inject("mockBaseUrl")}/api/v1`);
  vi.stubEnv("APP_URL", app);
  vi.stubEnv("NEXT_PUBLIC_REALTIME_URL", inject("mockBaseUrl"));
  vi.stubEnv("SESSION_SECRET", EXAMPLE_SESSION_SECRET);
  tokens ??= await login();
});
afterEach(() => vi.unstubAllEnvs());

async function call(
  method: string,
  path: string,
  {
    origin,
    body,
    cookie = true,
  }: { origin?: string | undefined; body?: unknown; cookie?: boolean } = {},
) {
  const headers = new Headers({ "accept-language": "ko" });
  if (cookie) headers.set("cookie", `${sessionCookieName()}=${await sealSession(tokens)}`);
  if (origin) headers.set("origin", origin);
  if (body !== undefined) headers.set("content-type", "application/vnd.api+json");
  const request = new NextRequest(`${app}/bff/api${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return handleApi(request, new URL(request.url).pathname.split("/").slice(3));
}
const codes = async (response: Response) =>
  ((await response.json()) as { errors: { code: string }[] }).errors.map((error) => error.code);
const postDocument = (title: string) => ({
  data: { type: "posts", attributes: { title, body: "본문" } },
});
async function countByTitle(title: string) {
  const { data } = await mockClient(tokens.accessToken).GET("/posts", {
    params: { query: { "filter[q]": title } },
  });
  return data!.data.length;
}

it("세션 토큰을 붙여 계약 목록을 그대로 돌려준다", async () => {
  const response = await call("GET", "/posts?page[size]=1");
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("application/vnd.api+json");
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("set-cookie")).toBeNull();
  expect(Array.isArray(((await response.json()) as { data: unknown }).data)).toBe(true);
});

it("Origin이 다르거나 없으면 상태 변경 요청을 403으로 막는다", async () => {
  const title = `bff-${randomUUID()}`;
  for (const origin of ["http://evil.test", undefined]) {
    const response = await call("POST", "/posts", { origin, body: postDocument(title) });
    expect(response.status).toBe(403);
    expect(await codes(response)).toEqual(["permission.denied"]);
  }
  expect(await countByTitle(title)).toBe(0);

  const { data } = await mockClient(tokens.accessToken).POST("/posts", {
    body: { data: { type: "posts", attributes: { title, body: "본문" } } },
  });
  const id = data!.data.id;
  const renamed = `${title}-renamed`;
  for (const origin of ["http://evil.test", undefined]) {
    const patch = await call("PATCH", `/posts/${id}`, {
      origin,
      body: { data: { type: "posts", id, attributes: { title: renamed } } },
    });
    expect(patch.status).toBe(403);
    expect(await codes(patch)).toEqual(["permission.denied"]);
    const remove = await call("DELETE", `/posts/${id}`, { origin });
    expect(remove.status).toBe(403);
    expect(await codes(remove)).toEqual(["permission.denied"]);
  }
  expect(await countByTitle(renamed)).toBe(0);
  expect(await countByTitle(title)).toBe(1);
});

it("다른 출처의 상태 변경 요청은 X-Bff-Reason: origin을 단다", async () => {
  const response = await call("POST", "/posts", {
    origin: "http://evil.test",
    body: postDocument(`bff-${randomUUID()}`),
  });
  expect(response.status).toBe(403);
  expect(response.headers.get("x-bff-reason")).toBe("origin");
});

it("같은 출처의 상태 변경은 본문과 함께 백엔드에 전달한다", async () => {
  const title = `bff-${randomUUID()}`;
  const response = await call("POST", "/posts", { origin: app, body: postDocument(title) });
  expect(response.status).toBe(201);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await countByTitle(title)).toBe(1);
});

it("세션이 없으면 401 auth.unauthenticated다", async () => {
  const response = await call("GET", "/posts", { cookie: false });
  expect(response.status).toBe(401);
  expect(response.headers.get("content-type")).toBe("application/vnd.api+json");
  expect(await codes(response)).toEqual(["auth.unauthenticated"]);
});

it("허용 목록 밖 경로는 백엔드에 닿기 전에 404·405다", async () => {
  const missing = await call("GET", "/me");
  expect(missing.status).toBe(404);
  expect(await codes(missing)).toEqual(["resource.not_found"]);
  const method = await call("DELETE", "/posts", { origin: app });
  expect(method.status).toBe(405);
  expect(method.headers.get("allow")).toBe("GET, POST");
});

it("백엔드 오류 문서와 상태를 그대로 전달한다", async () => {
  const id = randomUUID();
  const response = await call("PATCH", `/posts/${id}`, {
    origin: app,
    body: { data: { type: "posts", id, attributes: { title: "없음" } } },
  });
  expect(response.status).toBe(404);
  expect(await codes(response)).toEqual(["resource.not_found"]);
});

it("백엔드에 닿지 못하면 503 service.unavailable이다", async () => {
  vi.stubEnv("API_BASE_URL", "http://127.0.0.1:1/api/v1");
  const response = await call("GET", "/posts");
  expect(response.status).toBe(503);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await codes(response)).toEqual(["service.unavailable"]);
});
