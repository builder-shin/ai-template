import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { codes, newUser, type Session, signInAdmin, target, uniqueName } from "./support.ts";

const MEDIA_TYPE = "application/vnd.api+json";

async function write(author: Session, title: string): Promise<string> {
  const { data, response } = await author.api.POST("/api/v1/posts", {
    body: { data: { type: "posts", attributes: { title, body: "본문" } } },
  });
  if (data === undefined) throw new Error(`글을 쓰지 못했다: ${String(response.status)}`);
  return data.data.id;
}

async function role(manager: Session): Promise<string> {
  const { data, response } = await manager.api.POST("/api/v1/roles", {
    body: { data: { type: "roles", attributes: { name: uniqueName("role"), permissions: [] } } },
  });
  if (data === undefined) throw new Error(`역할을 만들지 못했다: ${String(response.status)}`);
  return data.data.id;
}

const sorted = (ids: readonly string[]) => [...ids].sort();

describe(`여러 ID 조회 (${target.name})`, () => {
  it("filter[id]로 사용자·역할·글·권한을 한 번에 가져온다", async () => {
    const manager = await signInAdmin();
    const query = (ids: string[]) => ({
      "filter[id]": [...ids, randomUUID()].join(","),
      "page[size]": 100,
    });

    const [u1, u2] = [await newUser(), await newUser()];
    const users = await manager.api.GET("/api/v1/users", {
      params: { query: query([u1.userId, u2.userId]) },
    });
    expect(sorted(users.data?.data.map((row) => row.id) ?? [])).toEqual(
      sorted([u1.userId, u2.userId]),
    );
    expect(users.data?.meta.page.total).toBe(2);

    const roleIds = [await role(manager), await role(manager)];
    const roles = await manager.api.GET("/api/v1/roles", { params: { query: query(roleIds) } });
    expect(sorted(roles.data?.data.map((row) => row.id) ?? [])).toEqual(sorted(roleIds));
    expect(roles.data?.meta.page.total).toBe(2);

    const postIds = [await write(u1, uniqueName("글")), await write(u1, uniqueName("글"))];
    const posts = await manager.api.GET("/api/v1/posts", { params: { query: query(postIds) } });
    expect(sorted(posts.data?.data.map((row) => row.id) ?? [])).toEqual(sorted(postIds));
    expect(posts.data?.meta.page.total).toBe(2);

    const permissions = await manager.api.GET("/api/v1/permissions", {
      params: { query: { "filter[id]": "posts:manage,users:read,nope:none" } },
    });
    expect(permissions.data?.data.map((row) => row.id)).toEqual(["posts:manage", "users:read"]);
  });

  it("filter[id]도 페이지를 따른다", async () => {
    const manager = await signInAdmin();
    const members = [await newUser(), await newUser(), await newUser()];
    const ids = members.map((member) => member.userId);
    const first = await manager.api.GET("/api/v1/users", {
      params: { query: { "filter[id]": ids.join(","), "page[size]": 2 } },
    });
    expect(first.data?.data).toHaveLength(2);
    expect(first.data?.meta.page.total).toBe(3);
    const next = first.data?.links.next;
    expect(next).toContain("filter%5Bid%5D=");
    expect(next).toContain("%2C");

    const response = await fetch(`${target.baseUrl}${next ?? ""}`, {
      headers: { Accept: MEDIA_TYPE, Authorization: `Bearer ${manager.accessToken}` },
    });
    const body = (await response.json()) as { data: { id: string }[] };
    expect(body.data).toHaveLength(1);
    const seen = [...(first.data?.data ?? []), ...body.data].map((row) => row.id);
    expect(sorted(seen)).toEqual(sorted(ids));
  });

  it("filter[id]는 볼 수 없는 글을 드러내지 않는다", async () => {
    const [authorA, other] = [await newUser(), await newUser()];
    const draft = await authorA.api.POST("/api/v1/posts", {
      body: {
        data: {
          type: "posts",
          attributes: { title: uniqueName("초안"), body: "본문", status: "draft" },
        },
      },
    });
    const id = draft.data?.data.id ?? "";
    expect(id).not.toBe("");
    const { data } = await other.api.GET("/api/v1/posts", {
      params: { query: { "filter[id]": id } },
    });
    expect(data?.data).toEqual([]);
    expect(data?.meta.page.total).toBe(0);
  });

  it("filter[id]가 비었거나 101개거나 형식이 틀리면 400이다", async () => {
    const manager = await signInAdmin();
    const many = Array.from({ length: 101 }, () => randomUUID()).join(",");
    for (const value of ["", "a,,b", many, "not-a-uuid"]) {
      const { error, response } = await manager.api.GET("/api/v1/users", {
        params: { query: { "filter[id]": value } },
      });
      expect(response.status).toBe(400);
      expect(codes(error)).toEqual(["jsonapi.invalid_query"]);
      expect(error?.errors[0]?.source?.parameter).toBe("filter[id]");
    }
  });
});
