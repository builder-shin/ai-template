import { HttpError } from "ra-core";
import { fetchOrHttpError } from "./errors";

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
}

/** 계약 오류 코드는 errors.<코드> 키로, 없으면 ra 기본 알림 키로 둔다. 번역은 알림이 한다. */
async function failure(response: Response) {
  const body = (await response.json().catch(() => null)) as {
    errors?: { code?: unknown }[];
  } | null;
  const code = body?.errors?.[0]?.code;
  return new HttpError(
    typeof code === "string" ? `errors.${code}` : "ra.notification.http_error",
    response.status,
  );
}

/**
 * D8의 세 요청으로 파일을 올리고 파일 id를 돌려준다.
 * 1. POST /bff/api/files 2. presigned URL에 PUT 3. PATCH /bff/api/files/{id} status ready
 * 어느 단계든 실패하면 HttpError를 던진다.
 */
export async function uploadFile(file: File, options: UploadOptions): Promise<string> {
  const { fetch: send, locale } = options;
  const api = async (path: string, method: string, data: object) => {
    const response = await fetchOrHttpError(send, `/bff/api/files${path}`, {
      method,
      credentials: "same-origin",
      headers: { Accept: mediaType, "Content-Type": mediaType, "Accept-Language": locale() },
      body: JSON.stringify({ data: { type: "files", ...data } }),
    });
    if (!response.ok) throw await failure(response);
    return (await response.json()) as FileDocument;
  };

  const { data } = await api("", "POST", {
    attributes: { filename: file.name, contentType: file.type, size: file.size },
  });
  const upload = data.meta?.upload;
  if (!upload) throw new HttpError("ra.notification.http_error", 0);
  // 스토리지는 다른 출처다. 세션 쿠키를 보내지 않는다.
  const put = await fetchOrHttpError(send, upload.url, {
    method: upload.method,
    headers: upload.headers,
    body: file,
    credentials: "omit",
  });
  if (!put.ok) throw new HttpError("ra.notification.http_error", put.status);
  await api(`/${encodeURIComponent(data.id)}`, "PATCH", {
    id: data.id,
    attributes: { status: "ready" },
  });
  return data.id;
}
