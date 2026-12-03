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
  // 호출할 때 globalThis.fetch를 읽는다. 모듈을 읽은 뒤 바뀐 fetch(시험 stub 등)도 따른다.
  const { declarations, locale, fetch: send = (...args) => globalThis.fetch(...args) } = options;
  let identity: Promise<AdminIdentity> | null = null;
  // 마지막으로 읽은 사용자. 다시 읽기가 중단(5xx·네트워크)되면 이것으로 화면을 유지한다.
  let last: AdminIdentity | null = null;
  // 읽기 순번. 늦게 끝난 옛 읽기가 그 뒤의 읽기·로그인·로그아웃이 정한 사용자를 덮지 않게 한다.
  let started = 0;
  let settled = 0;
  const remember = (user: AdminIdentity | null, order = ++started) => {
    if (order < settled) return;
    settled = order;
    last = user;
  };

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
    const order = ++started;
    const pending = session("GET").then(async (response) => {
      // 세션 없음·권한 상실이면 직전 사용자도 버린다.
      if (response.status === 401 || response.status === 403) remember(null, order);
      if (!response.ok)
        throw Object.assign(
          new Error(`errors.${(await errorCode(response)) ?? "auth.unauthenticated"}`),
          { status: response.status },
        );
      const user = (await response.json()) as AdminIdentity;
      remember(user, order);
      return user;
    });
    identity = pending;
    // 실패한 읽기는 기억하지 않는다. 그 사이 새 읽기가 시작됐으면 그것을 남긴다.
    pending.catch(() => {
      if (identity === pending) identity = null;
    });
    return pending;
  }
  const outage = (error: { status?: number }) => error.status !== 401 && error.status !== 403;
  // 같은 틱의 모든 호출이 같은 읽기를 기다리므로 대체도 공유한 약속 전체에 건다.
  // shortcut: 중단 중에는 호출마다 다시 읽는다. 요청이 많아지면 대체를 짧게 기억한다.
  const current = () =>
    (identity ?? load()).catch((error: { status?: number }) => {
      if (!last || !outage(error)) throw error;
      return last;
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
        // 출처 거절과 비관리자만 앱 문구로 바꾼다. 비활성·미인증 403은 자기 코드의 문구를 쓴다.
        if (response.status === 403 && response.headers.get("X-Bff-Reason") === "origin")
          throw new Error("auth.originMismatch");
        throw new Error(
          response.status === 403 && code === "permission.denied"
            ? "auth.noAdminAccess"
            : `errors.${code}`,
        );
      }
      const user = (await response.json()) as AdminIdentity;
      remember(user);
      identity = Promise.resolve(user);
    },
    async logout() {
      identity = null;
      remember(null);
      // 최선 노력: 네트워크 오류여도 ra가 캐시를 비우고 로그인으로 가도록 거절하지 않는다.
      await session("DELETE").catch(() => undefined);
    },
    async checkAuth() {
      // 화면을 옮길 때마다 다시 읽어 권한 변경을 반영한다(D10).
      // ra는 거절하면 logout()으로 쿠키까지 지운다. 세션 없음·권한 상실(401·403)만 거절하고
      // 5xx·네트워크 오류는 기억한 사용자를 유지한 채 통과시켜 다음 데이터 요청의 503 알림에 맡긴다(D23).
      await load().catch((error: { status?: number }) => {
        if (!outage(error)) throw error;
        console.warn("세션 확인 실패", { status: error.status });
        // 아무것도 기억하지 않는다. 다음 canAccess가 다시 읽고 중단이면 current()가 last로 대체한다.
        // 여기서 last를 고정하면 먼저 시작한 읽기의 늦은 401·403·권한 축소를 덮는다.
      });
    },
    // 실시간 me.updated가 부른다. 다음 canAccess·getIdentity가 /bff/session을 다시 읽는다.
    invalidate() {
      identity = null;
    },
    async checkError(error: { status?: number }) {
      if (error?.status !== 401) return;
      identity = null;
      remember(null);
      throw error;
    },
    async getIdentity() {
      const { id, name, email } = await current();
      return { id, fullName: name ?? email ?? id, ...(email ? { email } : {}) };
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
