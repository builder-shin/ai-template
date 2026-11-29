import { HttpError, type TranslateFunction } from "ra-core";
import { fetchOrHttpError, toHttpError } from "./errors";

const mediaType = "application/vnd.api+json";

interface FileDocument {
  data: {
    id: string;
    meta?: { upload?: { url: string; method: string; headers: Record<string, string> } };
  };
}

export interface UploadOptions {
  fetch: typeof fetch;
  locale: () => string;
  translate: TranslateFunction;
}

/**
 * dataProvider와 같은 toHttpError로 번역한다(meta.params 포함). files 필드 오류는 리소스 폼의
 * 필드가 아니므로 body를 싣지 않는다.
 */
async function failure(response: Response, translate: TranslateFunction) {
  const body: unknown = await response.json().catch(() => null);
  const { message, status } = toHttpError(response.status, body, translate, {}, response.headers);
  return new HttpError(message, status);
}

/**
 * D8의 세 요청으로 파일을 올리고 파일 id를 돌려준다.
 * 1. POST /bff/api/files 2. presigned URL에 PUT 3. PATCH /bff/api/files/{id} status ready
 * 어느 단계든 실패하면 HttpError를 던진다.
 */
export async function uploadFile(file: File, options: UploadOptions): Promise<string> {
  const { fetch: send, locale, translate } = options;
  const api = async (path: string, method: string, data: object) => {
    const response = await fetchOrHttpError(
      send,
      `/bff/api/files${path}`,
      {
        method,
        credentials: "same-origin",
        headers: { Accept: mediaType, "Content-Type": mediaType, "Accept-Language": locale() },
        body: JSON.stringify({ data: { type: "files", ...data } }),
      },
      translate,
    );
    if (!response.ok) throw await failure(response, translate);
    return (await response.json()) as FileDocument;
  };

  const { data } = await api("", "POST", {
    attributes: { filename: file.name, contentType: file.type, size: file.size },
  });
  const upload = data.meta?.upload;
  if (!upload) throw new HttpError(translate("ra.notification.http_error"), 0);
  // 스토리지는 다른 출처다. 세션 쿠키를 보내지 않는다.
  const put = await fetchOrHttpError(
    send,
    upload.url,
    {
      method: upload.method,
      headers: upload.headers,
      body: file,
      credentials: "omit",
    },
    translate,
  );
  // 스토리지의 401·403(서명 만료 등)은 세션과 무관하다. checkError가 로그아웃하지 않게 상태 0으로 둔다.
  if (!put.ok)
    throw new HttpError(
      translate("ra.notification.http_error"),
      put.status === 401 || put.status === 403 ? 0 : put.status,
    );
  await api(`/${encodeURIComponent(data.id)}`, "PATCH", {
    id: data.id,
    attributes: { status: "ready" },
  });
  return data.id;
}
