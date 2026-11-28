import "server-only";
import { randomBytes } from "node:crypto";
import type { components } from "@/lib/api/schema";
import type { ErrorCode } from "@/lib/generated/error-codes";

/** BFF가 백엔드에 보내기 전에 거절할 때 계약의 ErrorDocument로 답한다. */
export function bffError(
  status: 400 | 401 | 403 | 404 | 405,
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
