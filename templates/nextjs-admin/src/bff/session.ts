import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createApiClient } from "@/lib/api/client";
import { clientIpFromHeaders } from "@/lib/api/client-ip";
import { ApiError } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";
import { getEnv } from "@/lib/env";
import {
  expiredSessionCookie,
  sessionCookie,
  sessionCookieName,
  sessionFromTokens,
  unsealSession,
} from "@/lib/session/cookie";
import type { AdminIdentity } from "@/providers/identity";
import { backendTimeoutMs, backendUnavailable, bffError } from "./errors";
import { requestLocale } from "./locale";
import { isSameOrigin } from "./origin";

const credentialsSchema = z.object({ email: z.string().min(1), password: z.string().min(1) });

/** 백엔드 오류 응답을 바꾸지 않고 돌려주려고 ApiError가 본문을 읽기 전에 복제해 둔다. */
function backend(request: NextRequest, accessToken?: string) {
  const env = getEnv();
  const client = createApiClient({
    baseUrl: env.API_BASE_URL,
    locale: requestLocale(request),
    ...(accessToken ? { accessToken } : {}),
    clientIp: clientIpFromHeaders(request.headers, env.TRUSTED_CLIENT_IP_HEADER),
  });
  let failed: Response | undefined;
  // openapi-fetch는 onResponse를 역순으로 부르므로 나중에 붙인 이 미들웨어가 먼저 본다.
  client.use({
    onResponse({ response }) {
      failed = response.ok ? undefined : response.clone();
    },
  });
  const signal = () => AbortSignal.timeout(backendTimeoutMs);
  return {
    login: (email: string, password: string) =>
      client.POST("/sessions", {
        body: {
          data: { type: "sessions", attributes: { grantType: "password", email, password } },
        },
        signal: signal(),
      }),
    me: () => client.GET("/me", { signal: signal() }),
    /** 폐기는 최선 노력이다. 실패해도 호출한 쪽은 계속한다. */
    revoke: () => client.DELETE("/sessions/current", { signal: signal() }).catch(() => undefined),
    /** 백엔드 오류는 상태·ErrorDocument·Retry-After를 그대로, 닿지 못하면 503을 준다. */
    async failure(error: unknown): Promise<Response> {
      if (!(error instanceof ApiError)) throw error;
      if (error.status === 0 || !failed) return backendUnavailable();
      const response = new NextResponse(await failed.text(), { status: failed.status });
      for (const name of ["Content-Type", "Retry-After"]) {
        const value = failed.headers.get(name);
        if (value !== null) response.headers.set(name, value);
      }
      response.headers.set("Cache-Control", "no-store");
      return response;
    },
  };
}

function identity(document: components["schemas"]["UserMeDocument"]): AdminIdentity {
  const { id, attributes } = document.data;
  return {
    id,
    email: attributes.email,
    name: attributes.name,
    locale: attributes.locale,
    permissions: document.meta.permissions,
  };
}

const isAdmin = (user: AdminIdentity) => user.permissions.includes("admin:access");
const deniedAdmin = () => bffError(403, "permission.denied", "Admin access required");
const json = (user: AdminIdentity) =>
  NextResponse.json(user, { headers: { "Cache-Control": "no-store" } });

const readSession = (request: NextRequest) =>
  unsealSession(request.cookies.get(sessionCookieName())?.value);

/** 갱신은 proxy가 이미 했으므로 요청 쿠키만 읽는다. */
export async function currentSession(request: NextRequest): Promise<NextResponse> {
  const session = await readSession(request);
  if (!session) return toNext(bffError(401, "auth.unauthenticated", "Unauthenticated"));
  const api = backend(request, session.accessToken);
  let user: AdminIdentity;
  try {
    user = identity((await api.me()).data!);
  } catch (error) {
    const response = toNext(await api.failure(error));
    if (response.status === 401) response.cookies.set(expiredSessionCookie());
    return response;
  }
  if (isAdmin(user)) return json(user);
  // 권한을 잃은 관리자의 세션은 백엔드에서도 끝낸다.
  await api.revoke();
  const response = toNext(deniedAdmin());
  response.cookies.set(expiredSessionCookie());
  return response;
}

export async function createSession(request: NextRequest): Promise<NextResponse> {
  if (!isSameOrigin(request, getEnv().APP_URL))
    return toNext(bffError(403, "permission.denied", "Cross-origin request"));
  const credentials = credentialsSchema.safeParse(await request.json().catch(() => undefined));
  if (!credentials.success)
    return toNext(bffError(400, "jsonapi.invalid_document", "Invalid credentials document"));

  const anonymous = backend(request);
  let tokens: components["schemas"]["SessionWithTokensDocument"]["data"];
  try {
    tokens = (await anonymous.login(credentials.data.email, credentials.data.password)).data!.data;
  } catch (error) {
    return toNext(await anonymous.failure(error));
  }

  const api = backend(request, tokens.attributes.accessToken);
  let user: AdminIdentity;
  try {
    user = identity((await api.me()).data!);
  } catch (error) {
    // 폐기 응답이 기억한 오류를 덮지 않도록 먼저 오류 응답을 만든다. 확인 못 한 세션도 남기지 않는다.
    const response = toNext(await api.failure(error));
    await api.revoke();
    return response;
  }
  if (!isAdmin(user)) {
    await api.revoke();
    return toNext(deniedAdmin());
  }
  const response = json(user);
  response.cookies.set(await sessionCookie(sessionFromTokens(tokens.attributes, tokens.id)));
  return response;
}

export async function deleteSession(request: NextRequest): Promise<NextResponse> {
  if (!isSameOrigin(request, getEnv().APP_URL))
    return toNext(bffError(403, "permission.denied", "Cross-origin request"));
  const session = await readSession(request);
  if (session) await backend(request, session.accessToken).revoke();
  const response = new NextResponse(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
  response.cookies.set(expiredSessionCookie());
  return response;
}

function toNext(response: Response) {
  return new NextResponse(response.body, { status: response.status, headers: response.headers });
}
