import "server-only";
import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { clientIpFromHeaders } from "@/lib/api/client-ip";
import { getEnv } from "@/lib/env";
import { expiredSessionCookie, sessionCookieName, unsealSession } from "@/lib/session/cookie";
import { backendTimeoutMs, backendUnavailable, bffError } from "./errors";
import { requestLocale } from "./locale";
import { isSameOrigin } from "./origin";
import { matchProxyRoute } from "./routes";

const passedHeaders = ["Content-Type", "Retry-After", "Location"];

/** 허용 목록의 계약 경로만 세션 토큰을 붙여 전달한다. 갱신은 proxy가 이미 했다. */
export async function handleApi(
  request: NextRequest,
  segments: readonly string[],
): Promise<Response> {
  const route = matchProxyRoute(segments, request.method);
  if (!route.ok)
    return route.status === 404
      ? bffError(404, "resource.not_found", "Not Found")
      : bffError(405, "resource.not_found", "Method Not Allowed", { Allow: route.allow });

  const env = getEnv();
  if (request.method !== "GET" && !isSameOrigin(request, env.APP_URL))
    return bffError(403, "permission.denied", "Cross-origin request");

  const session = await unsealSession(request.cookies.get(sessionCookieName())?.value);
  if (!session) return bffError(401, "auth.unauthenticated", "Unauthenticated");

  // 브라우저의 Cookie·Authorization·전달 헤더는 옮기지 않도록 헤더를 새로 만든다.
  const headers = new Headers({
    Accept: "application/vnd.api+json",
    "Accept-Language": requestLocale(request),
    traceparent: `00-${randomBytes(16).toString("hex")}-${randomBytes(8).toString("hex")}-01`,
    Authorization: `Bearer ${session.accessToken}`,
  });
  const clientIp = clientIpFromHeaders(request.headers, env.TRUSTED_CLIENT_IP_HEADER);
  if (clientIp) headers.set("X-Forwarded-For", clientIp);
  const body = request.method === "GET" ? null : await request.arrayBuffer();
  const contentType = request.headers.get("content-type");
  if (body?.byteLength && contentType) headers.set("Content-Type", contentType);

  let upstream: Response;
  try {
    upstream = await fetch(`${env.API_BASE_URL}${route.path}${request.nextUrl.search}`, {
      method: request.method,
      headers,
      body: body?.byteLength ? body : null,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(backendTimeoutMs),
    });
  } catch {
    return backendUnavailable();
  }
  const response = new NextResponse(upstream.body, { status: upstream.status });
  for (const name of passedHeaders) {
    const value = upstream.headers.get(name);
    if (value !== null) response.headers.set(name, value);
  }
  response.headers.set("Cache-Control", "no-store");
  if (upstream.status === 401) response.cookies.set(expiredSessionCookie());
  return response;
}
