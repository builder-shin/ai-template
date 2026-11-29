import "server-only";
import { createApiClient } from "../api/client";
import { ApiError } from "../api/errors";
import { getEnv } from "../env";
import type { routing } from "../i18n/routing";
import { sessionFromTokens, type Session } from "./cookie";

type Flight = { result: Promise<Session>; expiresAt: number };
const flights = new Map<string, Flight>();
const memoMs = 30000;
export const refreshTimeoutMs = 10000;

/** 백엔드가 refresh 토큰을 거절했다(400·401·403). 그 밖의 실패는 일시 오류다. */
export class RefreshRejectedError extends Error {
  constructor(
    readonly status: number,
    options?: ErrorOptions,
  ) {
    super(`백엔드가 세션 갱신을 거절했다(${status}).`, options);
    this.name = "RefreshRejectedError";
  }
}

/** proxy만 호출한다. 실패도 기억해 불확실한 토큰을 즉시 다시 보내지 않는다. */
export function refreshSession(
  refreshToken: string,
  locale: (typeof routing.locales)[number],
  clientIp?: string,
) {
  const previous = flights.get(refreshToken);
  if (previous && Date.now() < previous.expiresAt) return previous.result;

  const client = createApiClient({ baseUrl: getEnv().API_BASE_URL, locale, clientIp });
  const flight: Flight = {
    expiresAt: Infinity,
    result: client
      .POST("/sessions", {
        body: {
          data: { type: "sessions", attributes: { grantType: "refreshToken", refreshToken } },
        },
        signal: AbortSignal.timeout(refreshTimeoutMs),
      })
      .then(
        ({ data }) => {
          if (!data) throw new Error("갱신 응답에 세션이 없다.");
          return sessionFromTokens(data.data.attributes, data.data.id);
        },
        (error: unknown) => {
          if (error instanceof ApiError && [400, 401, 403].includes(error.status))
            throw new RefreshRejectedError(error.status, { cause: error });
          throw error;
        },
      ),
  };
  flights.set(refreshToken, flight);
  const settled = () => {
    flight.expiresAt = Date.now() + memoMs;
    // 요청이 더 없어도 토큰을 메모리에서 치운다. 프로세스 종료를 막지 않는다.
    setTimeout(() => {
      if (flights.get(refreshToken) === flight) flights.delete(refreshToken);
    }, memoMs).unref();
  };
  void flight.result.then(settled, settled);
  return flight.result;
}
