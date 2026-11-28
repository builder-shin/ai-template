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
  declaration: ResourceDeclaration,
): HttpError {
  const errors = (body as { errors?: unknown } | null)?.errors;
  const list = Array.isArray(errors) ? errors.filter(isErrorObject) : [];
  const message = (error: ErrorObject) => {
    const params = error.meta?.params;
    return translate(`errors.${error.code}`, params && typeof params === "object" ? params : {});
  };
  const first = list[0];
  if (!first) return new HttpError(translate("ra.notification.http_error"), status, body);

  const fields: Record<string, string> = {};
  for (const error of list) {
    const pointer = typeof error.source?.pointer === "string" ? error.source.pointer : "";
    const attribute = /^\/data\/attributes\/([^/]+)$/.exec(pointer)?.[1];
    const relation = /^\/data\/relationships\/([^/]+)$/.exec(pointer)?.[1];
    const key = attribute
      ? attribute
      : relation
        ? relationKey(relation, declaration.relationships?.[relation]?.many === true)
        : undefined;
    if (key && !(key in fields)) fields[key] = message(error);
  }
  // ra-core는 body.errors를 폼 필드 오류로 읽으므로 JSON:API 배열은 남기지 않는다.
  const { errors: _errors, ...rest } = body as Record<string, unknown>;
  return new HttpError(
    message(first),
    status,
    Object.keys(fields).length ? { ...rest, errors: fields } : rest,
  );
}
