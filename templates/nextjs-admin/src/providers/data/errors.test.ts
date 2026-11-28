import { describe, expect, it } from "vitest";
import { defineResource } from "../resource";
import { toHttpError } from "./errors";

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
        ],
      },
      translate,
      users,
    );
    expect(error.body.errors).toEqual({
      roleIds: "t:errors.validation.required",
      authorId: "t:errors.validation.invalid",
      unknownId: "t:errors.validation.invalid",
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
});
