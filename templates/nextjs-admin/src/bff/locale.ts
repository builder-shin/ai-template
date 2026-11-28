import "server-only";

/** URL에 로케일이 없으므로 클라이언트가 보낸 Accept-Language의 첫 태그로 정한다. */
export function requestLocale(request: Request): "ko" | "en" {
  const first = request.headers.get("accept-language")?.split(",")[0]?.trim().toLowerCase();
  return first?.startsWith("en") ? "en" : "ko";
}
