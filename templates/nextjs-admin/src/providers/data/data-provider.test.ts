import { HttpError } from "ra-core";
import { describe, expect, it, vi } from "vitest";
import { defineResource } from "../resource";
import { createDataProvider } from ".";

const posts = defineResource({
  name: "posts",
  sort: ["createdAt", "publishedAt", "title"],
  filters: { q: "q", status: "status", authorId: "author", id: "id" },
  relationships: { author: { type: "users" } },
  writable: ["title", "body", "status"],
  access: {},
});
const users = defineResource({
  name: "users",
  sort: [],
  filters: {},
  relationships: { roles: { type: "roles", many: true } },
  writable: ["roleIds"],
  createOnly: ["email", "password", "name", "locale"],
  updateOnly: ["status"],
  access: {},
});

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/vnd.api+json" },
  });
const collection = (ids: string[], total = ids.length) => ({
  data: ids.map((id) => ({ id, type: "posts", attributes: { title: id } })),
  meta: { page: { number: 1, size: ids.length, total, totalPages: 1 } },
});
const translate = (key: string, options?: Record<string, unknown>) =>
  `${key}${options && Object.keys(options).length ? JSON.stringify(options) : ""}`;

function setup(
  respond: (url: URL, init: RequestInit) => Response | Promise<Response>,
  locale = "ko",
) {
  const fetch = vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(respond(new URL(String(input), "http://admin.test"), init ?? {})),
  );
  const provider = createDataProvider({
    declarations: [posts, users],
    translate,
    locale: () => locale,
    fetch: fetch as typeof globalThis.fetch,
  });
  const calls = () =>
    fetch.mock.calls.map(([input]) => new URL(String(input), "http://admin.test"));
  return { provider, fetch, calls };
}

describe("dataProvider", () => {
  it("요청은 같은 출처 /bff/api로만 가고 현재 언어를 보낸다", async () => {
    const { provider, fetch } = setup(() => json(200, collection([])), "en");
    await provider.getList("posts", {
      pagination: { page: 1, perPage: 10 },
      sort: { field: "createdAt", order: "DESC" },
      filter: {},
    });
    const [input, init] = fetch.mock.calls[0]!;
    expect(String(input)).toMatch(/^\/bff\/api\/posts\?/);
    expect(init?.credentials).toBe("same-origin");
    const headers = new Headers(init?.headers);
    expect(headers.get("Accept-Language")).toBe("en");
    expect(headers.get("Accept")).toBe("application/vnd.api+json");
    expect(headers.get("Content-Type")).toBe("application/vnd.api+json");
    await expect(provider.getOne("nope", { id: "1" })).rejects.toThrow(
      "nope: 리소스 선언이 없다 — src/resources에 defineResource로 선언한다",
    );
  });

  it("getList는 meta.page.total을 total로 준다", async () => {
    const { provider } = setup(() => json(200, collection(["a", "b"], 42)));
    const result = await provider.getList("posts", {
      pagination: { page: 1, perPage: 2 },
      sort: { field: "createdAt", order: "DESC" },
      filter: {},
    });
    expect(result).toEqual({
      data: [
        { id: "a", title: "a" },
        { id: "b", title: "b" },
      ],
      total: 42,
    });
  });

  it("getList는 perPage가 100을 넘으면 100개 페이지를 차례로 읽어 잇는다", async () => {
    const all = Array.from({ length: 1030 }, (_, index) => `p${index}`);
    const { provider, calls } = setup((url) => {
      const number = Number(url.searchParams.get("page[number]"));
      const size = Number(url.searchParams.get("page[size]"));
      return json(200, collection(all.slice((number - 1) * size, number * size), all.length));
    });
    const list = (page: number, perPage: number) =>
      provider.getList("posts", {
        pagination: { page, perPage },
        sort: { field: "createdAt", order: "DESC" },
        filter: {},
      });
    const pages = () =>
      calls().map((url) => [
        url.searchParams.get("page[number]"),
        url.searchParams.get("page[size]"),
      ]);

    const first = await list(1, 250);
    expect(first.total).toBe(1030);
    expect(first.data.map((record) => record.id)).toEqual(all.slice(0, 250));
    expect(pages()).toEqual([
      ["1", "100"],
      ["2", "100"],
      ["3", "100"],
    ]);

    const second = await list(2, 250);
    expect(second.data.map((record) => record.id)).toEqual(all.slice(250, 500));
    expect(pages().slice(3)).toEqual([
      ["3", "100"],
      ["4", "100"],
      ["5", "100"],
    ]);

    const exported = await list(1, 1000);
    expect(exported.data).toHaveLength(1000);
    const tail = await list(2, 1000);
    expect(tail.data.map((record) => record.id)).toEqual(all.slice(1000));
    expect(pages().slice(-2)).toEqual([
      ["10", "100"],
      ["11", "100"],
    ]);
  });

  it("URLSearchParams.size가 없는 브라우저에서도 쿼리를 보낸다", async () => {
    const size = vi
      .spyOn(URLSearchParams.prototype, "size", "get")
      .mockReturnValue(undefined as unknown as number);
    try {
      const { provider, calls } = setup(() => json(200, collection([])));
      await provider.getList("posts", {
        pagination: { page: 1, perPage: 5 },
        sort: { field: "title", order: "ASC" },
        filter: {},
      });
      expect(calls()[0]!.search).toBe("?page%5Bnumber%5D=1&page%5Bsize%5D=5&sort=title");
    } finally {
      size.mockRestore();
    }
  });

  it("getOne은 id를 인코딩해 단건을 읽는다", async () => {
    const { provider, fetch } = setup(() =>
      json(200, {
        data: {
          id: "u/1",
          type: "users",
          attributes: { name: "n" },
          relationships: { roles: { data: [{ type: "roles", id: "r1" }] } },
        },
      }),
    );
    await expect(provider.getOne("users", { id: "u/1" })).resolves.toEqual({
      data: { id: "u/1", name: "n", roleIds: ["r1"] },
    });
    expect(String(fetch.mock.calls[0]![0])).toBe("/bff/api/users/u%2F1");
  });

  it("getMany는 filter[id]와 ID 수만큼의 page[size]로 부르고 100개씩 나눈다", async () => {
    const ids = Array.from({ length: 150 }, (_, index) => `p${index}`);
    const { provider, calls } = setup((url) =>
      json(200, collection(url.searchParams.get("filter[id]")!.split(","))),
    );
    const result = await provider.getMany("posts", { ids });
    expect(result.data.map((record) => record.id)).toEqual(ids);
    expect(calls().map((url) => url.searchParams.get("page[size]"))).toEqual(["100", "50"]);
    expect(calls()[1]!.searchParams.get("filter[id]")).toBe(ids.slice(100).join(","));

    const single = setup((url) =>
      json(200, { data: { id: url.pathname.split("/").at(-1), type: "users", attributes: {} } }),
    );
    await expect(single.provider.getMany("users", { ids: ["u1", "u2"] })).resolves.toEqual({
      data: [{ id: "u1" }, { id: "u2" }],
    });
    expect(single.calls().map((url) => url.pathname)).toEqual([
      "/bff/api/users/u1",
      "/bff/api/users/u2",
    ]);
  });

  it("getManyReference는 대상 필드를 계약 필터로 바꾼다", async () => {
    const { provider, calls } = setup(() => json(200, collection([])));
    await provider.getManyReference("posts", {
      target: "authorId",
      id: "u1",
      pagination: { page: 1, perPage: 5 },
      sort: { field: "title", order: "ASC" },
      filter: { status: "draft" },
    });
    const query = calls()[0]!.searchParams;
    expect(query.get("filter[author]")).toBe("u1");
    expect(query.get("filter[status]")).toBe("draft");
    expect(query.get("sort")).toBe("title");
  });

  it("create·update·delete는 POST·PATCH·DELETE로 부른다", async () => {
    const { provider, fetch } = setup((_url, init) =>
      init.method === "DELETE"
        ? new Response(null, { status: 204 })
        : json(init.method === "POST" ? 201 : 200, {
            data: { id: "p1", type: "posts", attributes: { title: "t" } },
          }),
    );
    await expect(
      provider.create("posts", { data: { title: "t", createdAt: "x" } }),
    ).resolves.toEqual({ data: { id: "p1", title: "t" } });
    await provider.update("posts", {
      id: "p1",
      data: { id: "p1", title: "t", body: "b" },
      previousData: { id: "p1", title: "old", body: "b" },
    });
    await expect(
      provider.delete("posts", { id: "p1", previousData: { id: "p1", title: "t" } }),
    ).resolves.toEqual({ data: { id: "p1", title: "t" } });
    await expect(provider.delete("posts", { id: "p2" })).resolves.toEqual({ data: { id: "p2" } });

    const sent = fetch.mock.calls.map(([input, init]) => [
      init?.method,
      String(input),
      init?.body ? JSON.parse(String(init.body)) : undefined,
    ]);
    expect(sent).toEqual([
      ["POST", "/bff/api/posts", { data: { type: "posts", attributes: { title: "t" } } }],
      [
        "PATCH",
        "/bff/api/posts/p1",
        { data: { type: "posts", id: "p1", attributes: { title: "t" } } },
      ],
      ["DELETE", "/bff/api/posts/p1", undefined],
      ["DELETE", "/bff/api/posts/p2", undefined],
    ]);
  });

  it("create는 writable과 createOnly만, update는 writable과 updateOnly만 보낸다", async () => {
    const { provider, fetch } = setup((_url, init) =>
      json(init.method === "POST" ? 201 : 200, {
        data: { id: "u1", type: "users", attributes: { email: "a@example.com" } },
      }),
    );
    const password = "new-user-password"; // betterleaks:allow 사유: 단위 테스트 값
    const all = {
      email: "a@example.com",
      password,
      name: "A",
      locale: "en",
      status: "deactivated",
      roleIds: ["r1"],
      createdAt: "x",
    };
    const created = await provider.create("users", { data: all });
    await provider.update("users", {
      id: "u1",
      data: { id: "u1", ...all },
      previousData: { id: "u1", status: "active", roleIds: [] },
    });
    await provider.updateMany("users", { ids: ["u1"], data: all });

    const roles = { roles: { data: [{ type: "roles", id: "r1" }] } };
    const patch = {
      data: {
        type: "users",
        id: "u1",
        attributes: { status: "deactivated" },
        relationships: roles,
      },
    };
    expect(
      fetch.mock.calls.map(([input, init]) => [
        init?.method,
        String(input),
        JSON.parse(String(init?.body)),
      ]),
    ).toEqual([
      [
        "POST",
        "/bff/api/users",
        {
          data: {
            type: "users",
            attributes: { email: "a@example.com", password, name: "A", locale: "en" },
            relationships: roles,
          },
        },
      ],
      ["PATCH", "/bff/api/users/u1", patch],
      ["PATCH", "/bff/api/users/u1", patch],
    ]);
    // 비밀번호는 본문으로만 가고 URL·돌려준 레코드에 남지 않는다.
    expect(fetch.mock.calls.some(([input]) => String(input).includes(password))).toBe(false);
    expect(JSON.stringify(created)).not.toContain(password);
  });

  it("역할을 고르지 않으면 relationships.roles를 보내지 않는다", async () => {
    // 계약: 생략하면 member 역할, 빈 배열이면 역할 없음이다.
    const { provider, fetch } = setup(() =>
      json(201, { data: { id: "u1", type: "users", attributes: {} } }),
    );
    await provider.create("users", {
      data: { email: "a@example.com", password: "new-user-password" }, // betterleaks:allow 사유: 단위 테스트 값
    });
    expect(JSON.parse(String(fetch.mock.calls[0]![1]?.body))).toEqual({
      data: {
        type: "users",
        attributes: { email: "a@example.com", password: "new-user-password" }, // betterleaks:allow 사유: 단위 테스트 값
      },
    });
  });

  it("updateMany·deleteMany는 한 건씩 차례로 부르고 첫 실패에서 멈춘다", async () => {
    let active = 0;
    let maxActive = 0;
    const { provider, calls } = setup(async (url) => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 1));
      active -= 1;
      if (url.pathname.endsWith("/bad"))
        return json(404, { errors: [{ status: "404", code: "resource.not_found", title: "x" }] });
      return url.pathname.endsWith("/ok2") || url.pathname.endsWith("/ok1")
        ? new Response(null, { status: 204 })
        : json(200, { data: { id: "x", type: "posts", attributes: {} } });
    });
    await expect(provider.deleteMany("posts", { ids: ["ok1", "ok2"] })).resolves.toEqual({
      data: ["ok1", "ok2"],
    });
    await expect(
      provider.updateMany("posts", { ids: ["a", "bad", "c"], data: { status: "published" } }),
    ).rejects.toMatchObject({ status: 404, message: "errors.resource.not_found" });
    expect(calls().map((url) => url.pathname)).toEqual([
      "/bff/api/posts/ok1",
      "/bff/api/posts/ok2",
      "/bff/api/posts/a",
      "/bff/api/posts/bad",
    ]);
    expect(maxActive).toBe(1);
  });

  it("검증 오류는 필드 오류로, 나머지는 번역한 메시지로 던진다", async () => {
    const responses = [
      json(422, {
        errors: [
          {
            status: "422",
            code: "validation.too_short",
            title: "Too short",
            source: { pointer: "/data/attributes/title" },
            meta: { params: { min: 1 } },
          },
        ],
      }),
      json(409, { errors: [{ status: "409", code: "resource.conflict", title: "Conflict" }] }),
      new Response("<html>bad gateway</html>", { status: 502 }),
    ];
    const { provider } = setup(() => responses.shift()!);
    const create = () => provider.create("posts", { data: { title: "" } });

    const invalid = await create().catch((error: unknown) => error);
    expect(invalid).toBeInstanceOf(HttpError);
    expect(invalid).toMatchObject({
      status: 422,
      message: 'errors.validation.too_short{"min":1}',
      body: { errors: { title: 'errors.validation.too_short{"min":1}' } },
    });

    const conflict = await create().catch((error: unknown) => error);
    expect(conflict).toMatchObject({ status: 409, message: "errors.resource.conflict" });
    expect((conflict as HttpError).body.errors).toBeUndefined();

    await expect(create()).rejects.toMatchObject({
      status: 502,
      message: "ra.notification.http_error",
    });
  });
});
