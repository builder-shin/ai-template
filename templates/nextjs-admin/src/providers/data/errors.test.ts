import { describe, expect, it } from "vitest";
import { defineResource } from "../resource";
import { fetchOrHttpError, toHttpError } from "./errors";

const users = defineResource({
  name: "users",
  sort: [],
  filters: {},
  relationships: { author: { type: "users" }, roles: { type: "roles", many: true } },
  writable: [],
  access: {},
});
const translate = (key: string) => `t:${key}`;

describe("toHttpError", () => {
  it("관계 오류는 선언의 to-one·to-many에 맞는 키로 모은다", () => {
    const error = toHttpError(
      422,
      {
        errors: [
          { code: "validation.required", source: { pointer: "/data/relationships/roles" } },
          { code: "validation.invalid", source: { pointer: "/data/relationships/author" } },
          { code: "validation.invalid", source: { pointer: "/data/relationships/unknown" } },
          { code: "resource.not_found", source: { pointer: "/data/relationships/editor/data" } },
        ],
      },
      translate,
      users,
    );
    expect(error.body.errors).toEqual({
      roleIds: "t:errors.validation.required",
      authorId: "t:errors.validation.invalid",
      unknownId: "t:errors.validation.invalid",
      editorId: "t:errors.resource.not_found",
    });
  });

  it("code가 없는 errors 배열은 필드 오류로 남기지 않는다", () => {
    const error = toHttpError(
      500,
      { errors: [{ title: "boom" }], meta: { id: 1 } },
      translate,
      users,
    );
    expect(error.message).toBe("t:ra.notification.http_error");
    expect(error.body).toEqual({ meta: { id: 1 } });
    expect(toHttpError(502, "<html>", translate, users).body).toBe("<html>");
  });

  it("출처 거절 403은 auth.originMismatch 문구다", () => {
    const body = { errors: [{ code: "permission.denied" }] };
    const origin = new Headers({ "X-Bff-Reason": "origin" });
    expect(toHttpError(403, body, translate, users, origin).message).toBe("t:auth.originMismatch");
    expect(toHttpError(403, body, translate, users, new Headers()).message).toBe(
      "t:errors.permission.denied",
    );
    expect(toHttpError(403, body, translate, users).message).toBe("t:errors.permission.denied");
  });
});

describe("fetchOrHttpError", () => {
  const offline = () => Promise.reject(new TypeError("Failed to fetch"));

  it("dataProvider의 네트워크 오류도 다른 오류처럼 번역한 문구다", async () => {
    await expect(fetchOrHttpError(offline, "/x", {}, translate)).rejects.toMatchObject({
      message: "t:ra.notification.http_error",
      status: 0,
    });
  });

  it("번역기가 없는 authProvider는 ra 키를 그대로 둔다(알림이 번역한다)", async () => {
    await expect(fetchOrHttpError(offline, "/x", {})).rejects.toMatchObject({
      message: "ra.notification.http_error",
      status: 0,
    });
  });
});
