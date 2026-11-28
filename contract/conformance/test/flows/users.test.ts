import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  api,
  codes,
  LONE_SURROGATE,
  newUser,
  PASSWORD,
  problems,
  type Session,
  signIn,
  signInAdmin,
  target,
  uniqueEmail,
  uploadFile,
  userWith,
} from "./support.ts";

type Status = "active" | "deactivated" | "deleted";

describe(`사용자 관리 (${target.name})`, () => {
  it("관리자는 사용자를 찾아 전체 속성과 역할을 본다", async () => {
    const [manager, user] = await Promise.all([signInAdmin(), newUser()]);
    const { data, response } = await manager.api.GET("/api/v1/users", {
      params: { query: { "filter[q]": user.email, include: "roles" } },
    });
    expect(response.status).toBe(200);
    expect(data?.data.map((found) => [found.id, found.attributes.email])).toEqual([
      [user.userId, user.email],
    ]);
    expect(data?.included?.map((resource) => resource.type)).toEqual(["roles"]);
    const one = await manager.api.GET("/api/v1/users/{id}", {
      params: { path: { id: user.userId } },
    });
    expect(one.data?.data.attributes.email).toBe(user.email);
    const missing = await manager.api.GET("/api/v1/users/{id}", {
      params: { path: { id: randomUUID() } },
    });
    expect(missing.response.status).toBe(404);
  });

  it("users:read가 없으면 사용자를 보지 못한다", async () => {
    const user = await newUser();
    const { error, response } = await user.api.GET("/api/v1/users");
    expect(response.status).toBe(403);
    expect(codes(error)).toEqual(["permission.denied"]);
  });

  it("비활성화하면 세션이 끝나고 로그인하지 못하며, 다시 활성화하면 로그인한다", async () => {
    const [manager, user] = await Promise.all([signInAdmin(), newUser()]);
    const setStatus = (status: Status) =>
      manager.api.PATCH("/api/v1/users/{id}", {
        params: { path: { id: user.userId } },
        body: { data: { type: "users", id: user.userId, attributes: { status } } },
      });
    const deactivated = await setStatus("deactivated");
    expect(deactivated.data?.data.attributes.status).toBe("deactivated");
    expect((await user.api.GET("/api/v1/me")).response.status).toBe(401);
    const { error } = await api().POST("/api/v1/sessions", {
      body: {
        data: {
          type: "sessions",
          attributes: { grantType: "password", email: user.email, password: user.password },
        },
      },
    });
    expect(codes(error)).toEqual(["auth.account_deactivated"]);
    expect((await setStatus("active")).response.status).toBe(200);
    await signIn(user);
  });

  it("역할을 바꾸면 그 사용자의 권한에 곧바로 반영된다", async () => {
    const reader = await userWith(["users:read"]);
    const { data } = await reader.api.GET("/api/v1/me");
    expect(data?.meta.permissions).toEqual(["posts:create", "users:read"]);
    expect((await reader.api.GET("/api/v1/users")).response.status).toBe(200);
  });

  it("탈퇴 상태로 바꾸거나 없는 역할을 주지 못한다", async () => {
    const [manager, user] = await Promise.all([signInAdmin(), newUser()]);
    const update = (data: Record<string, unknown>) =>
      manager.api.PATCH("/api/v1/users/{id}", {
        params: { path: { id: user.userId } },
        body: { data: { type: "users", id: user.userId, ...data } },
      });
    const deleted = await update({ attributes: { status: "deleted" } });
    expect(deleted.response.status).toBe(422);
    expect(problems(deleted.error)).toEqual([
      ["validation.invalid_choice", "/data/attributes/status"],
    ]);
    const current = await manager.api.GET("/api/v1/users/{id}", {
      params: { path: { id: user.userId } },
    });
    const held = current.data?.data.relationships.roles.data ?? [];
    const missingRole = await update({
      relationships: { roles: { data: [...held, { type: "roles", id: randomUUID() }] } },
    });
    expect(missingRole.response.status).toBe(404);
    expect(problems(missingRole.error)).toEqual([
      ["resource.not_found", `/data/relationships/roles/data/${String(held.length)}`],
    ]);
  });

  it("역할 id에 짝 없는 서로게이트가 있어도 없는 역할과 같은 404다", async () => {
    // 없는 역할의 detail은 id를 그대로 담는다. 응답은 그 글자를 \uXXXX로 이스케이프해야 한다.
    const [manager, user] = await Promise.all([signInAdmin(), newUser()]);
    const { error, response } = await manager.api.PATCH("/api/v1/users/{id}", {
      params: { path: { id: user.userId } },
      body: {
        data: {
          type: "users",
          id: user.userId,
          relationships: { roles: { data: [{ type: "roles", id: LONE_SURROGATE }] } },
        },
      },
    });
    expect(response.status).toBe(404);
    expect(problems(error)).toEqual([["resource.not_found", "/data/relationships/roles/data/0"]]);
  });

  it("자기 자신이나 나보다 권한이 큰 사용자는 바꾸지 못하고, 내 권한을 넘는 역할은 주지 못한다", async () => {
    const manager = await userWith(["users:read", "users:manage"]);
    const stronger = await userWith(["roles:manage"]);
    const powerful = await userWith(["audit-logs:read"]);
    const deactivate = (userId: string) =>
      manager.api.PATCH("/api/v1/users/{id}", {
        params: { path: { id: userId } },
        body: { data: { type: "users", id: userId, attributes: { status: "deactivated" } } },
      });
    for (const userId of [manager.userId, stronger.userId]) {
      const { error, response } = await deactivate(userId);
      expect(response.status).toBe(403);
      expect(codes(error)).toEqual(["permission.denied"]);
    }
    const member = await newUser();
    const grant = await manager.api.PATCH("/api/v1/users/{id}", {
      params: { path: { id: member.userId } },
      body: {
        data: {
          type: "users",
          id: member.userId,
          relationships: { roles: { data: [{ type: "roles", id: powerful.roleId }] } },
        },
      },
    });
    expect(grant.response.status).toBe(403);
    expect(codes(grant.error)).toEqual(["permission.denied"]);
  });
  it("관리자가 만든 사용자는 바로 로그인하고 member 역할을 가진다", async () => {
    const manager = await signInAdmin();
    const email = uniqueEmail();
    const created = await manager.api.POST("/api/v1/users", {
      body: {
        data: { type: "users", attributes: { email, password: PASSWORD, name: "만든 사용자" } },
      },
    });
    expect(created.response.status).toBe(201);
    const id = created.data?.data.id ?? "";
    expect(created.data?.data.attributes.status).toBe("active");
    expect(created.data?.data.attributes.emailVerifiedAt).not.toBeNull();
    await expect(signIn({ email, password: PASSWORD })).resolves.toBeDefined();
    const found = await manager.api.GET("/api/v1/users/{id}", {
      params: { path: { id }, query: { include: "roles" } },
    });
    const names = found.data?.included?.flatMap((item) =>
      item.type === "roles" ? [item.attributes.name] : [],
    );
    expect(names).toEqual(["member"]);
    const logs = await manager.api.GET("/api/v1/audit-logs", {
      params: { query: { "filter[action]": "user.created", "filter[actor]": manager.userId } },
    });
    expect(logs.data?.data.map((log) => log.attributes.targetId)).toContain(id);
  });

  it("이메일은 정규화하고 대소문자만 다른 이메일은 중복이다", async () => {
    const manager = await signInAdmin();
    const local = `foo-${randomUUID()}`;
    const make = (email: string) =>
      manager.api.POST("/api/v1/users", {
        body: { data: { type: "users", attributes: { email, password: PASSWORD } } },
      });
    const first = await make(` ${local.replace("foo", "Foo")}@Example.com `);
    expect(first.response.status).toBe(201);
    // 가입(register)이 저장하는 값과 같다: 공백을 지우고 소문자로 바꾼다.
    expect(first.data?.data.attributes.email).toBe(`${local}@example.com`);
    const again = await make(`${local.toUpperCase()}@EXAMPLE.COM`);
    expect(again.response.status).toBe(422);
    expect(problems(again.error)).toEqual([["validation.already_taken", "/data/attributes/email"]]);
  });

  it("공백뿐인 이름은 가입과 같게 거절한다", async () => {
    const manager = await signInAdmin();
    const attributes = { password: PASSWORD, name: "   " };
    const registered = await api().POST("/api/v1/registrations", {
      body: {
        data: { type: "registrations", attributes: { email: uniqueEmail(), ...attributes } },
      },
    });
    const created = await manager.api.POST("/api/v1/users", {
      body: { data: { type: "users", attributes: { email: uniqueEmail(), ...attributes } } },
    });
    expect(registered.response.status).toBeGreaterThanOrEqual(400);
    expect(created.response.status).toBe(registered.response.status);
    expect(codes(created.error)).toEqual(codes(registered.error));
  });

  it("역할을 지정하면 그 역할만 갖고, 내 권한을 넘는 역할은 주지 못한다", async () => {
    const manager = await signInAdmin();
    const none = await manager.api.POST("/api/v1/users", {
      body: {
        data: {
          type: "users",
          attributes: { email: uniqueEmail(), password: PASSWORD },
          relationships: { roles: { data: [] } },
        },
      },
    });
    expect(none.response.status).toBe(201);
    expect(none.data?.data.relationships.roles.data).toEqual([]);
    const roles = await manager.api.GET("/api/v1/roles", {
      params: { query: { "filter[q]": "admin" } },
    });
    const adminRole = roles.data?.data.find((role) => role.attributes.name === "admin");
    const limited = await userWith(["users:manage"]);
    const body = (roleId: string) => ({
      data: {
        type: "users" as const,
        attributes: { email: uniqueEmail(), password: PASSWORD },
        relationships: { roles: { data: [{ type: "roles" as const, id: roleId }] } },
      },
    });
    const beyond = await limited.api.POST("/api/v1/users", { body: body(adminRole?.id ?? "") });
    expect(beyond.response.status).toBe(403);
    expect(codes(beyond.error)).toEqual(["permission.denied"]);
    const missing = await manager.api.POST("/api/v1/users", { body: body(randomUUID()) });
    expect(missing.response.status).toBe(404);
  });

  it("users:manage가 없으면 사용자를 만들지 못한다", async () => {
    const reader = await userWith(["users:read"]);
    const { error, response } = await reader.api.POST("/api/v1/users", {
      body: { data: { type: "users", attributes: { email: uniqueEmail(), password: PASSWORD } } },
    });
    expect(response.status).toBe(403);
    expect(codes(error)).toEqual(["permission.denied"]);
  });
});

describe(`사용자 삭제 (${target.name})`, () => {
  const remove = (session: Session, id: string) =>
    session.api.DELETE("/api/v1/users/{id}", { params: { path: { id } } });

  it("관리자가 사용자를 지우면 익명화되고 세션과 아바타와 붙지 않은 파일이 사라진다", async () => {
    const [manager, user] = await Promise.all([signInAdmin(), newUser()]);
    const [file, loose] = await Promise.all([uploadFile(user), uploadFile(user)]);
    const set = await user.api.PATCH("/api/v1/me", {
      body: {
        data: {
          type: "users",
          id: user.userId,
          relationships: { avatar: { data: { type: "files", id: file.id } } },
        },
      },
    });
    expect(set.response.status).toBe(200);
    const readFile = (id = file.id) =>
      manager.api.GET("/api/v1/files/{id}", { params: { path: { id } } });
    expect((await readFile()).response.status).toBe(200);
    expect((await readFile(loose.id)).response.status).toBe(200);
    expect((await remove(manager, user.userId)).response.status).toBe(204);
    expect((await user.api.GET("/api/v1/me")).response.status).toBe(401);
    const one = await manager.api.GET("/api/v1/users/{id}", {
      params: { path: { id: user.userId } },
    });
    expect(one.data?.data.attributes).toMatchObject({ status: "deleted", email: null, name: null });
    expect((await readFile()).response.status).toBe(404);
    expect((await readFile(loose.id)).response.status).toBe(404);
    await expect(signIn({ email: user.email, password: PASSWORD })).rejects.toThrow();
    const logs = await manager.api.GET("/api/v1/audit-logs", {
      params: {
        query: {
          "filter[action]": "user.deleted",
          "filter[actor]": manager.userId,
          "page[size]": 100,
        },
      },
    });
    expect(logs.data?.data.map((log) => log.attributes.targetId)).toContain(user.userId);
  });

  it("탈퇴한 사용자를 다시 지우면 409, 없는 사용자는 404다", async () => {
    const [manager, user] = await Promise.all([signInAdmin(), newUser()]);
    await remove(manager, user.userId);
    expect((await remove(manager, user.userId)).response.status).toBe(409);
    expect((await remove(manager, randomUUID())).response.status).toBe(404);
  });

  it("자기 자신과 나보다 권한이 큰 사용자는 지우지 못한다", async () => {
    const [manager, stronger] = await Promise.all([
      userWith(["users:manage"]),
      userWith(["users:manage", "roles:read"]),
    ]);
    for (const id of [manager.userId, stronger.userId]) {
      const { error, response } = await remove(manager, id);
      expect(response.status).toBe(403);
      expect(codes(error)).toEqual(["permission.denied"]);
    }
  });

  it("users:manage가 없으면 사용자를 지우지 못한다", async () => {
    const [reader, user] = await Promise.all([userWith(["users:read"]), newUser()]);
    const { error, response } = await remove(reader, user.userId);
    expect(response.status).toBe(403);
    expect(codes(error)).toEqual(["permission.denied"]);
  });
});
