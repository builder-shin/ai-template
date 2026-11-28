import type { AuthProvider } from "ra-core";
import { fetchOrHttpError } from "./data/errors";
import type { AdminIdentity } from "./identity";
import type { AccessAction, ResourceDeclaration } from "./resource";

export interface AuthProviderOptions {
  declarations: readonly ResourceDeclaration[];
  locale: () => string;
  fetch?: typeof fetch;
}

/** 계약 ErrorDocument의 첫 오류 코드 */
async function errorCode(response: Response): Promise<string | undefined> {
  const body = (await response.json().catch(() => null)) as {
    errors?: { code?: unknown }[];
  } | null;
  const code = body?.errors?.[0]?.code;
  return typeof code === "string" ? code : undefined;
}

/** ra-core authProvider. 세션은 BFF 쿠키에만 있고 브라우저는 /bff/session으로 사용자 정보만 읽는다(§7.3). */
export function createAuthProvider(
  options: AuthProviderOptions,
): AuthProvider & { invalidate(): void } {
  const { declarations, locale, fetch: send = globalThis.fetch } = options;
  let identity: Promise<AdminIdentity> | null = null;
  // invalidate 직전 사용자. 다시 읽기가 중단(5xx·네트워크)되면 이것으로 화면을 유지한다.
  let stale: Promise<AdminIdentity> | null = null;

  // 네트워크 오류(TypeError)는 HttpError("ra.notification.http_error", 0)이다(D23). checkAuth는 401·403만 거절한다.
  const session = (method: string, body?: unknown) =>
    fetchOrHttpError(send, "/bff/session", {
      method,
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        "Accept-Language": locale(),
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

  function load(): Promise<AdminIdentity> {
    const pending = session("GET").then(async (response) => {
      // 세션 없음·권한 상실이면 직전 사용자도 버린다.
      if (response.status === 401 || response.status === 403) stale = null;
      if (!response.ok)
        throw Object.assign(
          new Error(`errors.${(await errorCode(response)) ?? "auth.unauthenticated"}`),
          { status: response.status },
        );
      stale = null;
      return (await response.json()) as AdminIdentity;
    });
    identity = pending;
    // 실패한 읽기는 기억하지 않는다. 그 사이 새 읽기가 시작됐으면 그것을 남긴다.
    pending.catch(() => {
      if (identity === pending) identity = null;
    });
    return pending;
  }
  const outage = (error: { status?: number }) => error.status !== 401 && error.status !== 403;
  const current = () =>
    identity ??
    load().catch((error: { status?: number }) => {
      if (!stale || !outage(error)) throw error;
      return stale;
    });

  return {
    // LoginForm은 username, LoginWithEmail은 email을 보낸다(D20).
    async login({
      email,
      username,
      password,
    }: {
      email?: string;
      username?: string;
      password: string;
    }) {
      const response = await session("POST", { email: email ?? username, password });
      if (!response.ok) {
        const code = (await errorCode(response)) ?? "auth.unauthenticated";
        // 비관리자만 앱 문구로 바꾼다. 비활성·미인증 403은 자기 코드의 문구를 쓴다.
        throw new Error(
          response.status === 403 && code === "permission.denied"
            ? "auth.noAdminAccess"
            : `errors.${code}`,
        );
      }
      identity = Promise.resolve((await response.json()) as AdminIdentity);
      stale = null;
    },
    async logout() {
      identity = null;
      stale = null;
      // 최선 노력: 네트워크 오류여도 ra가 캐시를 비우고 로그인으로 가도록 거절하지 않는다.
      await session("DELETE").catch(() => undefined);
    },
    async checkAuth() {
      // 화면을 옮길 때마다 다시 읽어 권한 변경을 반영한다(D10).
      // ra는 거절하면 logout()으로 쿠키까지 지운다. 세션 없음·권한 상실(401·403)만 거절하고
      // 5xx·네트워크 오류는 기억한 사용자를 유지한 채 통과시켜 다음 데이터 요청의 503 알림에 맡긴다(D23).
      const remembered = identity ?? stale;
      await load().catch((error: { status?: number }) => {
        if (!outage(error)) throw error;
        console.warn("세션 확인 실패", { status: error.status });
        identity ??= remembered;
      });
    },
    // 실시간 me.updated가 부른다. 다음 canAccess·getIdentity가 /bff/session을 다시 읽는다.
    invalidate() {
      stale = identity ?? stale;
      identity = null;
    },
    async checkError(error: { status?: number }) {
      if (error?.status !== 401) return;
      identity = null;
      stale = null;
      throw error;
    },
    async getIdentity() {
      const { id, name, email } = await current();
      return { id, fullName: name ?? email ?? id };
    },
    async canAccess({ resource, action }: { resource: string; action: string }) {
      const user = await current().catch(() => null);
      if (!user?.permissions.includes("admin:access")) return false;
      const access = declarations.find((item) => item.name === resource)?.access;
      const codes =
        access && Object.hasOwn(access, action) ? access[action as AccessAction] : undefined;
      return codes !== undefined && codes.every((code) => user.permissions.includes(code));
    },
  };
}
