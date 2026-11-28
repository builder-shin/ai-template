import "server-only";
import { randomBytes } from "node:crypto";
import type { components } from "@/lib/api/schema";
import type { ErrorCode } from "@/lib/generated/error-codes";

/** BFF가 백엔드에 보내기 전에 거절할 때 계약의 ErrorDocument로 답한다. */
export function bffError(
  status: 400 | 401 | 403 | 404 | 405 | 503,
  code: ErrorCode,
  title: string,
  headers?: HeadersInit,
): Response {
  const document = {
    errors: [{ status: String(status), code, title }],
    meta: { traceId: randomBytes(16).toString("hex") },
  } satisfies components["schemas"]["ErrorDocument"];
  const response = new Response(JSON.stringify(document), {
    status,
    headers: new Headers(headers),
  });
  response.headers.set("Content-Type", "application/vnd.api+json");
  response.headers.set("Cache-Control", "no-store");
  return response;
}

/** 출처 검사의 거절. 관리 권한 거절(같은 403 permission.denied)과 화면 문구를 나누려고 이유를 단다. */
export const originMismatch = () =>
  bffError(403, "permission.denied", "Cross-origin request", { "X-Bff-Reason": "origin" });

/** 백엔드가 멈춰도 BFF 요청이 끝없이 기다리지 않게 한다. */
export const backendTimeoutMs = 10000;

/** 백엔드에 닿지 못했거나(fetch 예외) 시간이 지났다. */
export const backendUnavailable = () => bffError(503, "service.unavailable", "Service Unavailable");
