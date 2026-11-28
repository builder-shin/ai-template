import "server-only";

/** Origin이 없거나 "null"이면 다른 출처로 본다. */
export function isSameOrigin(request: Request, appUrl: string): boolean {
  return request.headers.get("origin") === new URL(appUrl).origin;
}
