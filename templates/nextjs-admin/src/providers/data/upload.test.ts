import { HttpError } from "ra-core";
import { describe, expect, it, vi } from "vitest";
import { createI18nProvider } from "../i18n";
import { defineResource } from "../resource";
import { createDataProvider } from ".";
import { uploadFile } from "./upload";

const posts = defineResource({
  name: "posts",
  sort: [],
  filters: {},
  relationships: { coverImage: { type: "files" } },
  writable: ["title", "coverImageId"],
  access: {},
});
const files = defineResource({
  name: "files",
  sort: [],
  filters: {},
  writable: [],
  access: {},
});

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/vnd.api+json" },
  });
const storage = "http://storage.test/_storage/k1?expires=1&signature=s";
const created = json(201, {
  data: {
    type: "files",
    id: "f1",
    attributes: { filename: "cover.png", contentType: "image/png", size: 4, status: "pending" },
    meta: {
      upload: {
        url: storage,
        method: "PUT",
        headers: { "Content-Type": "image/png", "x-amz-meta-owner": "u1" },
        expiresAt: "2026-11-28T00:10:00Z",
      },
    },
  },
});
const ready = json(200, {
  data: { type: "files", id: "f1", attributes: { status: "ready" } },
});
const saved = (status = 200) =>
  json(status, { data: { type: "posts", id: "p1", attributes: { title: "t" } } });
const png = () => new File([new Uint8Array([137, 80, 78, 71])], "cover.png", { type: "image/png" });

type Respond = (url: URL, init: RequestInit) => Response | Promise<Response>;

function setup(respond: Respond) {
  const fetch = vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(respond(new URL(String(input), "http://admin.test"), init ?? {})),
  );
  const provider = createDataProvider({
    declarations: [posts, files],
    translate: (key) => key,
    locale: () => "ko",
    fetch: fetch as typeof globalThis.fetch,
  });
  const calls = () =>
    fetch.mock.calls.map(([input, init]) => {
      const url = new URL(String(input), "http://admin.test");
      return `${init?.method} ${url.origin === "http://admin.test" ? url.pathname : url.href}`;
    });
  return { provider, fetch, calls };
}

/** 업로드 세 요청에 답하고, 나머지는 rest가 답한다. */
const uploads =
  (
    overrides: { put?: () => Response | Promise<Response>; ready?: () => Response },
    rest: Respond,
  ) =>
  (url: URL, init: RequestInit) => {
    if (url.pathname === "/bff/api/files" && init.method === "POST") return created.clone();
    if (url.href === storage) return overrides.put ? overrides.put() : new Response(null);
    if (url.pathname === "/bff/api/files/f1" && init.method === "PATCH")
      return overrides.ready ? overrides.ready() : ready.clone();
    return rest(url, init);
  };

describe("uploadFile", () => {
  it("파일을 만들고 presigned URL에 헤더를 붙여 PUT한 뒤 ready로 표시하고 id를 돌려준다", async () => {
    const { fetch, calls } = setup(uploads({}, () => saved()));
    const file = png();

    await expect(
      uploadFile(file, {
        fetch: fetch as typeof globalThis.fetch,
        locale: () => "en",
        translate: (key) => key,
      }),
    ).resolves.toBe("f1");

    expect(calls()).toEqual(["POST /bff/api/files", `PUT ${storage}`, "PATCH /bff/api/files/f1"]);
    const [create, put, mark] = fetch.mock.calls.map(([, init]) => init!) as [
      RequestInit,
      RequestInit,
      RequestInit,
    ];
    expect(JSON.parse(String(create.body))).toEqual({
      data: {
        type: "files",
        attributes: { filename: "cover.png", contentType: "image/png", size: 4 },
      },
    });
    expect(create.credentials).toBe("same-origin");
    expect(new Headers(create.headers).get("Accept-Language")).toBe("en");
    expect(put.headers).toEqual({ "Content-Type": "image/png", "x-amz-meta-owner": "u1" });
    expect(put.body).toBe(file);
    // 스토리지는 다른 출처다. 세션 쿠키를 보내지 않는다.
    expect(put.credentials).toBe("omit");
    expect(JSON.parse(String(mark.body))).toEqual({
      data: { type: "files", id: "f1", attributes: { status: "ready" } },
    });
  });

  it("업로드 PUT이 실패하면 리소스 요청을 보내지 않고 오류를 던진다", async () => {
    const { provider, calls } = setup(
      uploads({ put: () => new Response("<Error/>", { status: 403 }) }, () => saved()),
    );

    const error = await provider
      .update("posts", {
        id: "p1",
        data: { id: "p1", title: "t", coverImageId: { rawFile: png(), src: "blob:x", title: "x" } },
        previousData: { id: "p1", title: "t", coverImageId: null },
      })
      .catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(HttpError);
    // 스토리지의 401·403은 세션과 무관하다. checkError가 로그아웃하지 않도록 상태 0으로 둔다.
    expect(error).toMatchObject({ message: "ra.notification.http_error", status: 0 });
    expect(calls()).toEqual(["POST /bff/api/files", `PUT ${storage}`]);
    expect(calls()).not.toContain("PATCH /bff/api/posts/p1");

    const offline = setup(
      uploads({ put: () => Promise.reject(new TypeError("Failed to fetch")) }, () => saved()),
    );
    await expect(
      offline.provider.update("posts", {
        id: "p1",
        data: { coverImageId: { rawFile: png() } },
        previousData: { id: "p1" },
      }),
    ).rejects.toMatchObject({ message: "ra.notification.http_error", status: 0 });
    expect(offline.calls()).not.toContain("PATCH /bff/api/posts/p1");
  });

  it("ready 표시가 실패하면 저장하지 않는다", async () => {
    const { provider, calls } = setup(
      uploads(
        {
          ready: () =>
            json(422, {
              errors: [
                { status: "422", code: "file.upload_incomplete", title: "Upload incomplete" },
              ],
            }),
        },
        () => saved(201),
      ),
    );

    const error = await provider
      .create("posts", { data: { title: "t", coverImageId: { rawFile: png() } } })
      .catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({ message: "errors.file.upload_incomplete", status: 422 });
    // ra-core는 body.errors를 폼 필드 오류로 읽으므로 JSON:API 배열을 싣지 않는다.
    expect((error as HttpError).body?.errors).toBeUndefined();
    expect(calls()).not.toContain("POST /bff/api/posts");
  });

  it("계약 오류의 meta.params를 채워 번역하고 스토리지 401도 상태 0이다", async () => {
    const i18n = createI18nProvider();
    const tooLarge = setup((url) =>
      url.pathname === "/bff/api/files"
        ? json(422, {
            errors: [
              {
                status: "422",
                code: "file.too_large",
                title: "Too large",
                source: { pointer: "/data/attributes/size" },
                meta: { params: { max: 1048576 } },
              },
            ],
          })
        : saved(),
    );
    const error = (await uploadFile(png(), {
      fetch: tooLarge.fetch as typeof globalThis.fetch,
      locale: () => "ko",
      translate: i18n.translate,
    }).catch((reason: unknown) => reason)) as HttpError;
    expect(error.status).toBe(422);
    expect(error.message).toContain("1048576");
    expect(error.message).not.toContain("%{max}");
    expect(error.body).toBeNull();

    const unauthorized = setup(
      uploads({ put: () => new Response(null, { status: 401 }) }, () => saved()),
    );
    await expect(
      uploadFile(png(), {
        fetch: unauthorized.fetch as typeof globalThis.fetch,
        locale: () => "ko",
        translate: (key) => key,
      }),
    ).rejects.toMatchObject({ status: 0 });
  });

  it("출처 거절 403은 업로드와 리소스 저장 모두 auth.originMismatch 문구다", async () => {
    const { provider, fetch } = setup(
      () =>
        new Response(JSON.stringify({ errors: [{ code: "permission.denied" }] }), {
          status: 403,
          headers: { "Content-Type": "application/vnd.api+json", "X-Bff-Reason": "origin" },
        }),
    );
    const options = {
      fetch: fetch as typeof globalThis.fetch,
      locale: () => "ko",
      translate: (key: string) => key,
    };
    await expect(uploadFile(png(), options)).rejects.toMatchObject({
      message: "auth.originMismatch",
      status: 403,
    });
    await expect(provider.create("posts", { data: { title: "t" } })).rejects.toMatchObject({
      message: "auth.originMismatch",
      status: 403,
    });
  });

  it("여러 파일 관계의 새 파일은 조용히 보내지 않고 오류를 던진다", async () => {
    const gallery = defineResource({
      name: "galleries",
      sort: [],
      filters: {},
      relationships: { images: { type: "files", many: true } },
      writable: ["imageIds"],
      access: {},
    });
    const fetch = vi.fn(() => Promise.resolve(saved(201)));
    const provider = createDataProvider({
      declarations: [gallery],
      translate: (key) => key,
      locale: () => "ko",
      fetch: fetch as typeof globalThis.fetch,
    });
    await expect(
      provider.create("galleries", { data: { imageIds: ["f0", { rawFile: png() }] } }),
    ).rejects.toThrow("galleries.images");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("문자열 id는 다시 올리지 않고 null은 관계를 끊는다", async () => {
    const { provider, fetch, calls } = setup((url, init) =>
      saved(init.method === "POST" ? 201 : 200),
    );
    const body = (index: number) =>
      JSON.parse(String((fetch.mock.calls[index] as [string, RequestInit])[1].body));

    await provider.update("posts", {
      id: "p1",
      data: { id: "p1", title: "t", coverImageId: "f2" },
      previousData: { id: "p1", title: "t", coverImageId: "f0" },
    });
    await provider.create("posts", { data: { title: "t", coverImageId: null } });

    expect(calls()).toEqual(["PATCH /bff/api/posts/p1", "POST /bff/api/posts"]);
    expect(body(0).data.relationships).toEqual({
      coverImage: { data: { type: "files", id: "f2" } },
    });
    expect(body(1).data.relationships).toEqual({ coverImage: { data: null } });
  });

  it("업로드한 id로 관계를 저장하고 files의 meta는 record.meta로 남긴다", async () => {
    const download = "http://storage.test/_storage/k1?download";
    const { provider, fetch, calls } = setup(
      uploads({}, (url) =>
        url.pathname.startsWith("/bff/api/files/")
          ? json(200, {
              data: {
                type: "files",
                id: url.pathname.split("/").at(-1),
                attributes: { filename: "cover.png" },
                meta: { downloadUrl: download },
              },
            })
          : saved(201),
      ),
    );

    await provider.create("posts", { data: { title: "t", coverImageId: { rawFile: png() } } });
    const post = fetch.mock.calls.at(-1) as [string, RequestInit];
    expect(JSON.parse(String(post[1].body)).data.relationships).toEqual({
      coverImage: { data: { type: "files", id: "f1" } },
    });

    // files 선언에는 id 필터가 없어 getMany가 /files/{id}를 병렬로 부른다(§7.4 예외).
    const { data } = await provider.getMany("files", { ids: ["f1", "f2"] });
    expect(calls().slice(-2)).toEqual(["GET /bff/api/files/f1", "GET /bff/api/files/f2"]);
    expect(data.map((record) => record.meta)).toEqual([
      { downloadUrl: download },
      { downloadUrl: download },
    ]);
  });

  it("네트워크 오류는 ra.notification.http_error로 바꾼다", async () => {
    const { provider } = setup(() => {
      throw new TypeError("Failed to fetch");
    });

    const error = await provider.getOne("posts", { id: "p1" }).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({ message: "ra.notification.http_error", status: 0 });
  });
});
