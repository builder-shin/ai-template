import "server-only";
import type { ApiPaths } from "@/lib/api/paths";

type Method = "GET" | "POST" | "PATCH" | "DELETE";

/** 브라우저가 부를 수 있는 계약 경로. /me·/sessions는 /bff/session이 맡는다. */
export const proxyRoutes = {
  "/audit-logs": ["GET"],
  "/audit-logs/{id}": ["GET"],
  "/files": ["GET", "POST"],
  "/files/{id}": ["GET", "PATCH"],
  "/permissions": ["GET"],
  "/permissions/{id}": ["GET"],
  "/posts": ["GET", "POST"],
  "/posts/{id}": ["GET", "PATCH", "DELETE"],
  "/realtime-tickets": ["POST"],
  "/roles": ["GET", "POST"],
  "/roles/{id}": ["GET", "PATCH", "DELETE"],
  "/users": ["GET", "POST"],
  "/users/{id}": ["GET", "PATCH", "DELETE"],
} as const satisfies { readonly [P in keyof ApiPaths]?: readonly Method[] };

/** BFF가 직접 부르는 백엔드 경로(src/bff/session.ts, src/lib/session, src/lib/realtime/actions.ts). 브라우저 프록시로 넘기지 않는다(G13). 생성기 목록(scripts/gen-resource/contract.ts)이 이를 덮는다. */
export const bffOwnedRoutes = ["POST /sessions", "GET /me", "DELETE /sessions/current"] as const;
const bffOwnedPaths = new Set(bffOwnedRoutes.map((route) => route.split(" ")[1]));

const segmentPattern = /^[A-Za-z0-9][A-Za-z0-9._:~-]*$/;

export function matchProxyRoute(
  segments: readonly string[],
  method: string,
  routes: { readonly [path: string]: readonly string[] } = proxyRoutes,
):
  | { ok: true; path: string }
  | { ok: false; status: 404 }
  | { ok: false; status: 405; allow: string } {
  // 점 구간·디코딩된 슬래시·%·빈 구간은 백엔드에서 다른 경로가 될 수 있어 막는다.
  if (!segments.every((segment) => segmentPattern.test(segment) && !segment.includes("..")))
    return { ok: false, status: 404 };
  const path = `/${segments.join("/")}`;
  for (const [route, methods] of Object.entries(routes)) {
    const parts = route.slice(1).split("/");
    const matches =
      parts.length === segments.length &&
      parts.every((part, index) => part.startsWith("{") || part === segments[index]);
    if (!matches) continue;
    // {id}로 걸린 BFF 경로(sessions/current)는 모든 메서드를, 그 밖은 BFF가 부르는 메서드를 막는다.
    // 대소문자를 가리지 않는 백엔드도 있어 소문자로 비교한다.
    const owned = path.toLowerCase();
    if (
      (bffOwnedPaths.has(owned) && route !== path) ||
      (bffOwnedRoutes as readonly string[]).includes(`${method} ${owned}`)
    )
      return { ok: false, status: 404 };
    if (!(methods as readonly string[]).includes(method))
      return { ok: false, status: 405, allow: methods.join(", ") };
    return { ok: true, path: `/${segments.map(encodeURIComponent).join("/")}` };
  }
  return { ok: false, status: 404 };
}
