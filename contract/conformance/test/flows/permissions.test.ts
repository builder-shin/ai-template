import { describe, expect, it } from "vitest";
import { createApiClient } from "../../src/client.ts";
import { codes, newUser, signInAdmin, target } from "./support.ts";

/** 계약의 PermissionCode 목록(코드 순). */
const CODES = [
  "admin:access",
  "audit-logs:read",
  "files:read",
  "posts:create",
  "posts:manage",
  "roles:manage",
  "roles:read",
  "users:manage",
  "users:read",
];

describe(`권한 (${target.name})`, () => {
  it("등록된 권한을 코드 순으로 보고, 역순으로도 정렬한다", async () => {
    const manager = await signInAdmin();
    const { data, response } = await manager.api.GET("/api/v1/permissions", {
      params: { query: { "page[size]": 100 } },
    });
    expect(response.status).toBe(200);
    expect(data?.data.map((permission) => permission.id)).toEqual(CODES);
    for (const permission of data?.data ?? []) {
      expect(permission.attributes.description).not.toBe("");
      expect(permission.id.startsWith(`${permission.attributes.group}:`)).toBe(true);
    }
    const reversed = await manager.api.GET("/api/v1/permissions", {
      params: { query: { sort: "-id", "page[size]": 100 } },
    });
    expect(reversed.data?.data.map((permission) => permission.id)).toEqual([...CODES].reverse());
  });

  it("권한 하나를 코드로 조회하고, 없는 코드는 404다", async () => {
    const [manager, user] = await Promise.all([signInAdmin(), newUser()]);
    const one = await manager.api.GET("/api/v1/permissions/{id}", {
      params: { path: { id: "files:read" } },
    });
    expect(one.response.status).toBe(200);
    expect(one.data?.data).toMatchObject({
      type: "permissions",
      id: "files:read",
      attributes: { group: "files" },
    });
    const missing = await manager.api.GET("/api/v1/permissions/{id}", {
      params: { path: { id: "nope:none" } },
    });
    expect(missing.response.status).toBe(404);
    expect(codes(missing.error)).toEqual(["resource.not_found"]);
    const denied = await user.api.GET("/api/v1/permissions/{id}", {
      params: { path: { id: "files:read" } },
    });
    expect(denied.response.status).toBe(403);
  });

  it("id의 콜론을 %3A로 보내도 같은 권한을 준다", async () => {
    const manager = await signInAdmin();
    const sent: string[] = [];
    const client = createApiClient({
      baseUrl: target.baseUrl,
      accessToken: manager.accessToken,
      fetch: (request) => {
        sent.push(new URL(request.url).pathname);
        return fetch(request);
      },
    });
    const one = await client.GET("/api/v1/permissions/{id}", {
      params: { path: { id: "files:read" } },
    });
    expect(sent).toEqual(["/api/v1/permissions/files%3Aread"]);
    expect(one.response.status).toBe(200);
    expect(one.data?.data.id).toBe("files:read");
  });

  it("roles:read가 없으면 권한 목록을 보지 못한다", async () => {
    const user = await newUser();
    const { error, response } = await user.api.GET("/api/v1/permissions");
    expect(response.status).toBe(403);
    expect(codes(error)).toEqual(["permission.denied"]);
  });
});
