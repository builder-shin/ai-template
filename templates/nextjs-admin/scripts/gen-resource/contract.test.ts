import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { postsDeclaration } from "../../src/resources/posts/resource";
import { usersDeclaration } from "../../src/resources/users/resource";
import { bffOwnedRoutes } from "../../src/bff/routes";
import { bffOwned, declarationFromContract, type OpenApi } from "./contract";
import { GenerateError } from "../generator/names";
import { resolveContractPaths } from "../gen-config.mjs";

const contract = parse(
  readFileSync(resolveContractPaths(resolve(import.meta.dirname, "../..")).openapi, "utf8"),
) as OpenApi;

describe("계약에서 리소스 선언 만들기", () => {
  it("posts 계약에서 M1 선언과 같은 정렬·필터·쓰기 필드를 만든다", () => {
    const posts = declarationFromContract(contract, "posts");
    expect(posts.sort).toEqual(postsDeclaration.sort);
    expect(posts.filters).toEqual(postsDeclaration.filters);
    expect(posts.relationships).toEqual(postsDeclaration.relationships);
    expect(posts.writable).toEqual(postsDeclaration.writable);
    expect(posts.filters).toMatchObject({ authorId: "author" });
    expect(posts.writable).toContain("coverImageId");
    expect(posts.createOnly).toEqual([]);
    expect(posts.updateOnly).toEqual([]);
    // access 키가 없는 PATCH·DELETE는 프록시에도 열지 않는다(G14).
    expect(posts.routes).toEqual({ "/posts": ["GET", "POST"], "/posts/{id}": ["GET"] });
  });

  it("users 계약에서 createOnly·updateOnly를 나눈다", () => {
    const users = declarationFromContract(contract, "users");
    expect(users.writable).toEqual(usersDeclaration.writable);
    expect(users.createOnly).toEqual(usersDeclaration.createOnly);
    expect(users.updateOnly).toEqual(usersDeclaration.updateOnly);
    expect(users.relationships).toEqual(usersDeclaration.relationships);
  });

  it("x-permission으로 access를 만든다", () => {
    expect(declarationFromContract(contract, "users").access).toEqual(usersDeclaration.access);
    // 편집 화면은 GET {id}로 읽고 만들기는 저장 뒤 편집으로 가므로 읽기 권한도 요구한다.
    expect(declarationFromContract(contract, "users").access.edit).toEqual([
      "users:read",
      "users:manage",
    ]);
    const posts = declarationFromContract(contract, "posts");
    // GET 목록에 x-permission이 없으면 공개 읽기다. 쓰기 동작에 없으면 키를 넣지 않는다(G14).
    expect(posts.access).toEqual({
      list: postsDeclaration.access.list,
      show: postsDeclaration.access.show,
      create: postsDeclaration.access.create,
    });
    expect(posts.review).toEqual([
      expect.stringMatching(/^edit: x-permission이 없다\(PATCH \/api\/v1\/posts\/\{id\}\)/),
      expect.stringMatching(/^delete: x-permission이 없다\(DELETE \/api\/v1\/posts\/\{id\}\)/),
    ]);
  });

  it("BFF가 맡는 경로는 열지 않는다: sessions는 POST 없이 GET 목록만 연다", () => {
    const sessions = declarationFromContract(contract, "sessions");
    expect(sessions.routes).toEqual({ "/sessions": ["GET"] });
    expect(sessions.sort).toEqual(["createdAt", "lastUsedAt"]);
    expect(sessions.relationships).toEqual({ user: { type: "users" } });
    expect(sessions.writable).toEqual([]);
    expect(sessions.createOnly).toEqual([]);
    expect(Object.keys(sessions.access)).toEqual(["list"]);
    expect(sessions.review.map((item) => item.split(":")[0])).toEqual([
      "show",
      "create",
      "edit",
      "delete",
    ]);
  });

  it("show는 항목 GET의 x-permission을 먼저 쓰고 편집은 그 읽기 권한도 요구한다", () => {
    const stricter = structuredClone(contract);
    stricter.paths["/api/v1/users/{id}"]!.get!["x-permission"] = "users:manage";
    const users = declarationFromContract(stricter, "users");
    expect(users.access.show).toEqual(["users:manage"]);
    expect(users.access.list).toEqual(["users:read"]);
    expect(users.access.edit).toEqual(["users:manage"]);
  });

  it("{id} 경로가 BFF가 맡는 구체 경로에 걸리면 열지 않고 review에 올린다", () => {
    const granted = structuredClone(contract);
    granted.paths["/api/v1/sessions/{id}"]!.delete!["x-permission"] = "users:manage";
    const sessions = declarationFromContract(granted, "sessions");
    expect(sessions.access.delete).toEqual(["users:manage"]);
    expect(sessions.routes).toEqual({ "/sessions": ["GET"] });
    expect(sessions.review).toContainEqual(
      expect.stringMatching(/^delete: .*DELETE \/api\/v1\/sessions\/\{id\}.*\/sessions\/current/),
    );
  });

  it("런타임 bffOwnedRoutes는 모두 생성기 목록이 덮는다", () => {
    // 생성기는 server-only인 src/bff/routes.ts를 실행 때 가져올 수 없어 목록을 따로 두고 여기서 묶는다.
    for (const route of bffOwnedRoutes)
      expect(
        bffOwned.some((entry) => entry === route || entry === `* ${route.split(" ")[1]}`),
        route,
      ).toBe(true);
  });

  it.each(["comments", "me"])("브라우저가 부를 GET 목록이 없으면 거절한다 (%s)", (name) => {
    expect(() => declarationFromContract(contract, name)).toThrow(GenerateError);
    expect(() => declarationFromContract(contract, name)).toThrow(`GET /api/v1/${name}`);
  });
});
