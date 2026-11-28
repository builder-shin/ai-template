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
});
