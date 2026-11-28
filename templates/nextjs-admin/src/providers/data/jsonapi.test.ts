import { describe, expect, it } from "vitest";
import { defineResource, relationKey } from "../resource";
import { jsonEqual, listQuery, toDocument, toRecord } from "./jsonapi";

const posts = defineResource({
  name: "posts",
  sort: ["createdAt", "publishedAt", "title"],
  filters: { q: "q", status: "status", authorId: "author", id: "id" },
  relationships: { author: { type: "users" }, tags: { type: "tags", many: true } },
  writable: ["title", "body", "status", "authorId", "tagIds"],
  access: {},
});

describe("JSON:API 변환", () => {
  it("관계를 <이름>Id·<단수>Ids로 펼친다", () => {
    expect(relationKey("author", false)).toBe("authorId");
    expect(relationKey("roles", true)).toBe("roleIds");
    const record = toRecord({
      id: "p1",
      attributes: { title: "t" },
      relationships: {
        author: { data: { type: "users", id: "u1" } },
        roles: {
          data: [
            { type: "roles", id: "r1" },
            { type: "roles", id: "r2" },
          ],
        },
        coverImage: { data: null },
        comments: {},
      },
    });
    expect(record).toEqual({
      id: "p1",
      title: "t",
      authorId: "u1",
      roleIds: ["r1", "r2"],
      coverImageId: null,
    });
    expect(record).not.toHaveProperty("commentIds");
    expect(record).not.toHaveProperty("commentsId");
  });

  it("수정 문서는 바뀐 쓰기 필드만 담고 관계 키는 relationships로 보낸다", () => {
    const previous = {
      id: "p1",
      title: "old",
      body: "same",
      status: "draft",
      authorId: "u1",
      tagIds: ["a", "b"],
      createdAt: "2026-01-01T00:00:00Z",
    };
    const changed = {
      ...previous,
      title: "new",
      tagIds: ["a", "c"],
      createdAt: "2027-01-01T00:00:00Z",
    };
    expect(toDocument(posts, changed, previous, "p1")).toEqual({
      data: {
        type: "posts",
        id: "p1",
        attributes: { title: "new" },
        relationships: {
          tags: {
            data: [
              { type: "tags", id: "a" },
              { type: "tags", id: "c" },
            ],
          },
        },
      },
    });
    expect(toDocument(posts, { title: "t", authorId: null, createdAt: "x" })).toEqual({
      data: {
        type: "posts",
        attributes: { title: "t" },
        relationships: { author: { data: null } },
      },
    });
  });

  it("목록 쿼리는 허용한 정렬·필터만 보내고 내림차순은 -를 붙인다", () => {
    const query = listQuery(posts, {
      pagination: { page: 2, perPage: 25 },
      sort: { field: "title", order: "DESC" },
      filter: { q: "x", status: "draft", authorId: "u1", unknown: "y", empty: "" },
    });
    expect([...query]).toEqual([
      ["page[number]", "2"],
      ["page[size]", "25"],
      ["sort", "-title"],
      ["filter[q]", "x"],
      ["filter[status]", "draft"],
      ["filter[author]", "u1"],
    ]);
    expect(listQuery(posts, { sort: { field: "id", order: "ASC" } }).has("sort")).toBe(false);
    expect(listQuery(posts, { sort: { field: "createdAt", order: "ASC" } }).get("sort")).toBe(
      "createdAt",
    );
    expect(
      listQuery(posts, { filter: { id: ["a", "b"], q: null, status: undefined } }).toString(),
    ).toBe("filter%5Bid%5D=a%2Cb");
  });

  it("Date 필터 값은 toISOString으로 보낸다", () => {
    const logs = defineResource({
      name: "audit-logs",
      sort: [],
      filters: { createdFrom: "createdFrom", id: "id", size: "size" },
      writable: [],
      access: {},
    });
    const from = new Date("2026-11-01T00:00:00Z");
    const query = listQuery(logs, {
      filter: { createdFrom: from, id: [new Date(0), "b"], size: 0 },
    });
    expect([...query]).toEqual([
      ["filter[createdFrom]", "2026-11-01T00:00:00.000Z"],
      ["filter[id]", "1970-01-01T00:00:00.000Z,b"],
      ["filter[size]", "0"],
    ]);
  });

  it("JSON 값 비교는 구조가 같으면 같다고 본다", () => {
    expect(jsonEqual({ a: [1, { b: null }] }, { a: [1, { b: null }] })).toBe(true);
    expect(jsonEqual({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
    expect(jsonEqual([1, 2], [2, 1])).toBe(false);
    expect(jsonEqual({ a: 1 }, { a: 1, b: undefined })).toBe(false);
    expect(jsonEqual(null, {})).toBe(false);
    expect(jsonEqual([], {})).toBe(false);
    expect(jsonEqual("1", 1)).toBe(false);
  });
});
