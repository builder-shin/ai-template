import { HttpError, type TranslateFunction } from "ra-core";
import { relationKey, type ResourceDeclaration } from "../resource";

type ErrorObject = { code: string; source?: { pointer?: unknown }; meta?: { params?: unknown } };

const isErrorObject = (value: unknown): value is ErrorObject =>
  value !== null && typeof value === "object" && typeof (value as ErrorObject).code === "string";

/** 계약 ErrorDocument를 ra-core HttpError로 옮긴다. 필드 오류는 body.errors에 번역한 문구로 둔다. */
export function toHttpError(
  status: number,
  body: unknown,
  translate: TranslateFunction,
  declaration: Pick<ResourceDeclaration, "relationships">,
  headers?: Headers,
): HttpError {
  const errors = (body as { errors?: unknown } | null)?.errors;
  const list = Array.isArray(errors) ? errors.filter(isErrorObject) : [];
  const message = (error: ErrorObject) => {
    const params = error.meta?.params;
    return translate(`errors.${error.code}`, params && typeof params === "object" ? params : {});
  };
  // ra-core는 body.errors를 폼 필드 오류로 읽으므로 JSON:API 배열(규격에 맞지 않는 것 포함)은 남기지 않는다.
  const rest =
    body !== null && typeof body === "object" && !Array.isArray(body)
      ? Object.fromEntries(Object.entries(body).filter(([key]) => key !== "errors"))
      : body;
  // BFF 출처 거절은 관리 권한 거절과 같은 코드라 헤더로 가려 설정 문제임을 알린다.
  if (status === 403 && headers?.get("X-Bff-Reason") === "origin")
    return new HttpError(translate("auth.originMismatch"), status, rest);
  const first = list[0];
  if (!first) return new HttpError(translate("ra.notification.http_error"), status, rest);

  const fields: Record<string, string> = {};
  for (const error of list) {
    const pointer = typeof error.source?.pointer === "string" ? error.source.pointer : "";
    const attribute = /^\/data\/attributes\/([^/]+)$/.exec(pointer)?.[1];
    // 없는 대상 404는 식별자(`/data/relationships/<이름>/data/...`)를 가리키므로 관계 이름까지만 본다.
    const relation = /^\/data\/relationships\/([^/]+)(?:\/|$)/.exec(pointer)?.[1];
    const key = attribute
      ? attribute
      : relation
        ? relationKey(relation, declaration.relationships?.[relation]?.many === true)
        : undefined;
    if (key && !(key in fields)) fields[key] = message(error);
  }
  return new HttpError(
    message(first),
    status,
    Object.keys(fields).length ? { ...(rest as object), errors: fields } : rest,
  );
}

/**
 * fetch의 네트워크 오류(TypeError)는 응답이 없으므로 상태 0의 ra 기본 알림으로 바꾼다(D23).
 * translate를 주면(dataProvider·upload) toHttpError처럼 번역한 문구다. authProvider는 키 그대로이고 알림이 번역한다.
 */
export async function fetchOrHttpError(
  send: typeof fetch,
  input: string,
  init: RequestInit,
  translate?: TranslateFunction,
): Promise<Response> {
  try {
    return await send(input, init);
  } catch (error) {
    const key = "ra.notification.http_error";
    if (error instanceof TypeError) throw new HttpError(translate ? translate(key) : key, 0);
    throw error;
  }
}
