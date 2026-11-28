import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { adminFixture, collection, resourceDocument } from "./admin-fixture.js";
import { errorCode, mediaType } from "./session-fixture.js";
it("사용자 목록의 검색·상태·역할·정렬·페이지와 역할·아바타 include를 조회한다", async () => {
  const f = await adminFixture(),
    member = await f.addUser("member");
  const data = await f.unit.run(async (tx) => {
    const file = await tx.file.create({
      data: {
        ownerId: member.user.id,
        key: "admin-avatar-" + member.user.id,
        filename: "avatar.png",
        contentType: "image/png",
        size: 1n,
        status: "ready",
      },
    });
    await tx.user.update({
      where: { id: member.user.id },
      data: { name: "검색 회원", avatarFileId: file.id },
    });
    const role = await tx.role.findUniqueOrThrow({ where: { name: "member" } });
    return { file, role };
  });
  const r = await f.get(
    "users?filter[q]=" +
      encodeURIComponent("검색") +
      "&filter[status]=active&filter[role]=" +
      data.role.id +
      "&sort=-name,email&include=roles,avatar&page[size]=1",
  );
  expect(r.status).toBe(200);
  const doc = collection(r.text);
  expect(doc.data.map((r) => r.id)).toEqual([member.user.id]);
  expect(doc.meta.page.total).toBe(1);
  expect(doc.included?.map((r) => r.type).sort()).toEqual(["files", "roles"]);
  const single = await f.get("users/" + member.user.id + "?fields[users]=name");
  expect(single.status).toBe(200);
  expect(resourceDocument(single.text).data.attributes).toEqual({ name: "검색 회원" });
  expect((await f.get("users", member.session.attributes.accessToken)).status).toBe(403);
});
it("사용자 역할 교체는 실제 권한을 갱신하고 비활성화는 access와 refresh를 폐기한다", async () => {
  const f = await adminFixture(),
    member = await f.addUser("member");
  const role = await f.unit.run((tx) =>
    tx.role.create({ data: { name: "관리 읽기", permissions: ["users:read"] } }),
  );
  expect(
    (
      await f.patch("users", member.user.id, {
        relationships: { roles: { data: [{ type: "roles", id: role.id }] } },
      })
    ).status,
  ).toBe(200);
  const mine = await f.get("me", member.session.attributes.accessToken);
  expect(JSON.parse(mine.text) as unknown).toMatchObject({ meta: { permissions: ["users:read"] } });
  expect(
    (await f.patch("users", member.user.id, { attributes: { status: "deactivated" } })).status,
  ).toBe(200);
  expect((await f.get("me", member.session.attributes.accessToken)).status).toBe(401);
  const refresh = await f.post("sessions", {
    grantType: "refreshToken",
    refreshToken: member.session.attributes.refreshToken,
  });
  expect(refresh.status).toBe(401);
  expect(
    (await f.patch("users", member.user.id, { attributes: { status: "active" } })).status,
  ).toBe(200);
  expect((await member.login()).status).toBe(201);
  const stored = await f.unit.run((tx) =>
    tx.session.findUniqueOrThrow({ where: { id: member.session.id } }),
  );
  expect(stored.revokedReason).toBe("account_deactivated");
});
it("자신에게 없는 역할 권한은 다른 사용자에게 부여할 수 없다", async () => {
  const f = await adminFixture(),
    member = await f.addUser("member");
  const roles = await f.unit.run(async (tx) => {
    const manager = await tx.role.create({
      data: { name: "사용자 관리자", permissions: ["users:manage"] },
    });
    await tx.userRole.create({ data: { userId: member.user.id, roleId: manager.id } });
    return tx.role.findUniqueOrThrow({ where: { name: "admin" } });
  });
  const r = await f.patch(
    "users",
    f.user.id,
    { relationships: { roles: { data: [{ type: "roles", id: roles.id }] } } },
    member.session.attributes.accessToken,
  );
  expect(r.status).toBe(403);
  expect(errorCode(r.text)).toBe("permission.denied");
});
it("users:manage와 posts:create를 가진 관리자는 회원에게 admin 역할을 부여할 수 없다", async () => {
  const f = await adminFixture(),
    manager = await f.addUser("member"),
    member = await f.addUser("member");
  const admin = await f.unit.run(async (tx) => {
    const role = await tx.role.create({
      data: { name: "역할 부여 관리자", permissions: ["users:manage", "posts:create"] },
    });
    await tx.userRole.deleteMany({ where: { userId: manager.user.id } });
    await tx.userRole.create({ data: { userId: manager.user.id, roleId: role.id } });
    return tx.role.findUniqueOrThrow({ where: { name: "admin" } });
  });
  const before = await f.unit.run((tx) =>
    tx.userRole.findMany({ where: { userId: member.user.id }, orderBy: { roleId: "asc" } }),
  );
  const r = await f.patch(
    "users",
    member.user.id,
    {
      relationships: { roles: { data: [{ type: "roles", id: admin.id }] } },
    },
    manager.session.attributes.accessToken,
  );
  expect(r.status).toBe(403);
  expect(errorCode(r.text)).toBe("permission.denied");
  expect(JSON.parse(r.text) as unknown).toMatchObject({
    errors: [
      { status: "403", code: "permission.denied", title: "자신에게 없는 권한은 부여할 수 없다" },
    ],
  });
  expect(
    await f.unit.run((tx) =>
      tx.userRole.findMany({ where: { userId: member.user.id }, orderBy: { roleId: "asc" } }),
    ),
  ).toEqual(before);
});
it("filter[id]로 사용자·역할·권한 목록을 걸러 낸다", async () => {
  const f = await adminFixture(),
    a = await f.addUser("member"),
    b = await f.addUser("member");
  const users = await f.get(`users?filter[id]=${a.user.id},${b.user.id},${a.user.id}&sort=email`);
  expect(users.status).toBe(200);
  expect(
    collection(users.text)
      .data.map((r) => r.id)
      .sort(),
  ).toEqual([a.user.id, b.user.id].sort());
  const role = await f.unit.run((tx) => tx.role.findUniqueOrThrow({ where: { name: "member" } }));
  const roles = await f.get(`roles?filter[id]=${role.id}`);
  expect(collection(roles.text).data.map((r) => r.id)).toEqual([role.id]);
  const perms = await f.get("permissions?filter[id]=files:read,roles:read");
  expect(collection(perms.text).data.map((r) => r.id)).toEqual(["files:read", "roles:read"]);
  const bad = await f.get("users?filter[id]=not-a-uuid");
  expect(bad.status).toBe(400);
  expect(errorCode(bad.text)).toBe("jsonapi.invalid_query");
});
it("admin POST /users creates a verified member who signs in at once and audits user.created", async () => {
  const f = await adminFixture();
  const email = `created-${randomUUID()}@example.test`;
  const password = "admin-created-password"; // betterleaks:allow 사유: CI의 가짜 비밀번호다
  const created = await f.post("users", {
    email: ` ${email.toUpperCase()} `,
    password,
    name: " 만든 회원 ",
  });
  expect(created.status).toBe(201);
  expect(created.headers.location).toBeUndefined();
  const doc = resourceDocument(created.text);
  expect(doc.data.attributes).toMatchObject({ email, name: "만든 회원", status: "active" });
  expect(doc.data.attributes.emailVerifiedAt).not.toBeNull();
  const stored = await f.unit.run((tx) =>
    tx.user.findUniqueOrThrow({
      where: { id: doc.data.id },
      include: { roles: { include: { role: true } } },
    }),
  );
  expect(stored.roles.map((r) => r.role.name)).toEqual(["member"]);
  const login = await f.http
    .post("/api/v1/sessions")
    .set("Content-Type", mediaType)
    .send({ data: { type: "sessions", attributes: { grantType: "password", email, password } } });
  expect(login.status).toBe(201);
  const again = await f.post("users", { email: email.toUpperCase(), password });
  expect(again.status).toBe(422);
  expect(JSON.parse(again.text) as unknown).toMatchObject({
    errors: [{ code: "validation.already_taken", source: { pointer: "/data/attributes/email" } }],
  });
  const audits = await f.unit.run((tx) =>
    tx.auditLog.findMany({ where: { action: { in: ["user.created", "user.roles_changed"] } } }),
  );
  expect(audits).toMatchObject([
    { action: "user.created", actorUserId: f.user.id, targetType: "users", targetId: doc.data.id },
  ]);
});
it("admin DELETE /users/{id} anonymizes the user, ends sessions and removes unreferenced files", async () => {
  const f = await adminFixture(),
    member = await f.addUser("member");
  const created = (key: string) =>
    f.unit.run((tx) =>
      tx.file.create({
        data: {
          ownerId: member.user.id,
          key: `admin-delete-${key}-${member.user.id}`,
          filename: key + ".png",
          contentType: "image/png",
          size: 1n,
          status: "ready",
        },
      }),
    );
  const file = await created("avatar"),
    loose = await created("loose");
  await f.unit.run((tx) =>
    tx.user.update({ where: { id: member.user.id }, data: { avatarFileId: file.id } }),
  );
  expect((await f.get("files/" + file.id)).status).toBe(200);
  expect((await f.get("files/" + loose.id)).status).toBe(200);
  const remove = (id: string) =>
    f.http.delete("/api/v1/users/" + id).set("Authorization", "Bearer " + f.token);
  const removed = await remove(member.user.id);
  expect(removed.status).toBe(204);
  expect(removed.text).toBe("");
  expect((await f.get("me", member.session.attributes.accessToken)).status).toBe(401);
  expect((await member.login()).status).toBe(401);
  const stored = await f.unit.run((tx) =>
    tx.user.findUniqueOrThrow({ where: { id: member.user.id }, include: { roles: true } }),
  );
  expect(stored).toMatchObject({
    status: "deleted",
    email: null,
    name: null,
    passwordHash: null,
    avatarFileId: null,
    roles: [],
  });
  expect((await f.get("files/" + file.id)).status).toBe(404);
  expect((await f.get("files/" + loose.id)).status).toBe(404);
  expect(await f.unit.run((tx) => tx.file.count({ where: { ownerId: member.user.id } }))).toBe(0);
  const audits = await f.unit.run((tx) =>
    tx.auditLog.findMany({ where: { action: "user.deleted" } }),
  );
  expect(audits).toMatchObject([
    { actorUserId: f.user.id, targetType: "users", targetId: member.user.id },
  ]);
  const again = await remove(member.user.id);
  expect(again.status).toBe(409);
  expect(errorCode(again.text)).toBe("resource.conflict");
  expect((await remove(randomUUID())).status).toBe(404);
  const self = await remove(f.user.id);
  expect(self.status).toBe(403);
  expect(errorCode(self.text)).toBe("permission.denied");
});
