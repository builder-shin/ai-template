import { NextResponse, type NextRequest } from "next/server";
import { requestLocale } from "./bff/locale";
import { clientIpFromHeaders } from "./lib/api/client-ip";
import { getEnv } from "./lib/env";
import {
  expiredSessionCookie,
  sessionCookie,
  sessionCookieName,
  unsealSession,
} from "./lib/session/cookie";
import { RefreshRejectedError, refreshSession } from "./lib/session/refresh";

/** 요청과 응답 양쪽에서 세션 쿠키를 지운다. 로그인 화면 이동은 ra-core checkAuth가 맡는다. */
function clearSession(request: NextRequest) {
  request.cookies.delete(sessionCookieName());
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set(expiredSessionCookie());
  return response;
}

/** 만료 60초 전에 세션을 갱신한다. 어떤 경우에도 리디렉션하지 않는다. */
export default async function proxy(request: NextRequest): Promise<NextResponse> {
  const cookie = request.cookies.get(sessionCookieName())?.value;
  const session = await unsealSession(cookie);
  if (!session) return cookie ? clearSession(request) : NextResponse.next();
  if (Date.parse(session.accessTokenExpiresAt) - Date.now() >= 60000) return NextResponse.next();

  try {
    const clientIp = clientIpFromHeaders(request.headers, getEnv().TRUSTED_CLIENT_IP_HEADER);
    const renewed = await refreshSession(session.refreshToken, requestLocale(request), clientIp);
    const next = await sessionCookie(renewed);
    // BFF route가 같은 요청에서 새 토큰을 읽도록 요청 쿠키도 바꾼다.
    request.cookies.set(next.name, next.value);
    const response = NextResponse.next({ request: { headers: request.headers } });
    response.cookies.set(next);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    // 일시 오류는 쿠키를 남긴다. 기억한 실패가 끝나는 30초 뒤 다시 갱신한다.
    return error instanceof RefreshRejectedError ? clearSession(request) : NextResponse.next();
  }
}

export const config = {
  matcher: ["/((?!_next|_vercel|icon\\.svg|favicon\\.ico|robots\\.txt).*)"],
};
