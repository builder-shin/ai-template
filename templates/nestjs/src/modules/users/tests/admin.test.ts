import { afterEach, expect, it } from "vitest";
import { parseQuery } from "../../../core/jsonapi/query.js";
import type { UsersAdminService } from "../index.js";
import { adminFixture, admin, uid, otherId, adminId, memberId, customId } from "./admin-fixture.js";
const fixtures: ReturnType<typeof adminFixture>[] = [];
afterEach(() => {
  for (const f of fixtures.splice(0)) f.close();
});
function setup() {
  const f = adminFixture();
  fixtures.push(f);
  return {
    ...f,
    f,
    service: f.service(),
  };
}
const query = () => parseQuery("", { page: { defaultSize: 20, maxSize: 100 } });
it("역할 목록 갱신은 기존 부여를 교체하고 빈 목록은 전부 회수한다", async () => {
  const { f, service } = setup();
  await service.update(admin, otherId, {
    relationships: { roles: { data: [{ type: "roles", id: customId }] } },
  });
  expect(f.state.assignments.filter((a) => a.userId === otherId)).toEqual([
    { userId: otherId, roleId: customId },
  ]);
  await service.update(admin, otherId, { relationships: { roles: { data: [] } } });
  expect(f.state.assignments.filter((a) => a.userId === otherId)).toEqual([]);
  expect(f.state.audits.map((a) => a.action)).toEqual(["user.roles_changed", "user.roles_changed"]);
});
it("역할 교체는 commit 뒤 roles 알림과 재검사를 보낸다", async () => {
  const { f, service } = setup();
  await service.update(admin, otherId, {
    relationships: { roles: { data: [{ type: "roles", id: customId }] } },
  });
  expect(f.events).toEqual([
    { name: "me.updated", rooms: ["user:" + otherId], payload: { meta: { changed: ["roles"] } } },
    { name: "recheck", userId: otherId },
  ]);
});
it("비활성화는 모든 세션을 account_deactivated로 폐기하고 감사를 남긴다", async () => {
  const { f, service } = setup();
  await service.update(admin, otherId, { attributes: { status: "deactivated" } });
  expect(f.state.users.find((u) => u.id === otherId)?.status).toBe("deactivated");
  expect(f.state.sessions.map((s) => s.revokedReason)).toEqual([
    "account_deactivated",
    "account_deactivated",
  ]);
  expect(f.state.audits).toMatchObject([
    { action: "user.deactivated", actorUserId: uid, targetType: "users", targetId: otherId },
  ]);
  expect(f.events).toContainEqual({
    name: "session.revoked",
    rooms: ["user:" + otherId],
    payload: { meta: { reason: "account_deactivated" } },
  });
  expect(f.events).toContainEqual({
    name: "me.updated",
    rooms: ["user:" + otherId],
    payload: { meta: { changed: ["status"] } },
  });
});
it("재활성화는 user.reactivated를 기록하며 폐기한 세션을 되살리지 않는다", async () => {
  const { f, service } = setup();
  await service.update(admin, otherId, { attributes: { status: "deactivated" } });
  await service.update(admin, otherId, { attributes: { status: "active" } });
  expect(f.state.audits.map((a) => a.action)).toEqual(["user.deactivated", "user.reactivated"]);
  expect(f.state.sessions.every((s) => s.revokedAt !== null)).toBe(true);
});
it.each<Parameters<UsersAdminService["update"]>[2]>([
  { attributes: { status: "deactivated" } },
  { relationships: { roles: { data: [{ type: "roles", id: memberId }] } } },
])("마지막 활성 admin을 제거하는 $attributes $relationships 갱신은 거절한다", async (data) => {
  const { f, service } = setup();
  // 자기 변경의 403을 먼저 통과하도록 다른 관리자가 일반 역할로 같은 실제 권한을 가진다.
  const role = f.state.roles.find((r) => r.id === customId);
  if (!role) throw new Error("관리 역할이 없다");
  role.permissions = [...admin.permissions];
  f.state.assignments.push({ userId: otherId, roleId: customId });
  await expect(service.update({ ...admin, userId: otherId }, uid, data)).rejects.toMatchObject({
    init: { status: 422, code: "role.last_admin_protected" },
  });
  expect(f.state.assignments).toContainEqual({ userId: uid, roleId: adminId });
  expect(f.state.audits).toEqual([]);
  expect(f.events).toEqual([]);
});
it("저장된 admin 권한이 비어 있어도 admin 역할 부여에는 모든 실제 권한이 필요하다", async () => {
  const { f, service } = setup();
  const limited = { ...admin, permissions: new Set(["users:manage"] as const) };
  await expect(
    service.update(limited, otherId, {
      relationships: { roles: { data: [{ type: "roles", id: adminId }] } },
    }),
  ).rejects.toMatchObject({ init: { status: 403, code: "permission.denied" } });
  expect(f.state.assignments.filter((a) => a.userId === otherId)).toEqual([
    { userId: otherId, roleId: memberId },
  ]);
});
it("없는 역할은 404이며 부분 교체나 감사가 남지 않는다", async () => {
  const { f, service } = setup();
  await expect(
    service.update(admin, otherId, {
      relationships: { roles: { data: [{ type: "roles", id: uid }] } },
    }),
  ).rejects.toMatchObject({ init: { status: 404, code: "resource.not_found" } });
  expect(f.state.audits).toEqual([]);
});
it("UUID가 아닌 역할 참조는 DB 오류 대신 404이며 사용자를 바꾸지 않는다", async () => {
  const { f, service } = setup();
  await expect(
    service.update(admin, otherId, {
      relationships: { roles: { data: [{ type: "roles", id: "bad-role" }] } },
    }),
  ).rejects.toMatchObject({ init: { status: 404, code: "resource.not_found" } });
  expect(f.state.assignments).toContainEqual({ userId: otherId, roleId: memberId });
  expect(f.state.audits).toEqual([]);
});
it("동일한 역할 집합과 상태는 알림과 감사를 만들지 않는다", async () => {
  const { f, service } = setup();
  await service.update(admin, otherId, {
    attributes: { status: "active" },
    relationships: {
      roles: {
        data: [
          { type: "roles", id: memberId },
          { type: "roles", id: memberId },
        ],
      },
    },
  });
  expect(f.events).toEqual([]);
  expect(f.state.audits).toEqual([]);
});
it("commit 실패는 사용자와 세션과 감사를 되돌리고 알림을 보내지 않는다", async () => {
  const { f, service } = setup();
  f.failCommit = true;
  await expect(
    service.update(admin, otherId, { attributes: { status: "deactivated" } }),
  ).rejects.toThrow("commit 실패");
  expect(f.state.users[1]?.status).toBe("active");
  expect(f.state.sessions.every((s) => s.revokedAt === null)).toBe(true);
  expect(f.state.audits).toEqual([]);
  expect(f.events).toEqual([]);
});
it("삭제된 사용자는 관리 API로 재활성화할 수 없다", async () => {
  const { f, service } = setup();
  if (f.state.users[1]) f.state.users[1].status = "deleted";
  await expect(
    service.update(admin, otherId, { attributes: { status: "active" } }),
  ).rejects.toMatchObject({ init: { status: 409, code: "resource.conflict" } });
  expect(f.state.users[1]?.status).toBe("deleted");
});
it("탈퇴한 사용자의 역할만 바꾸는 요청은 409다", async () => {
  const { f, service } = setup();
  const user = f.state.users.find((u) => u.id === otherId);
  if (!user) throw new Error("대상 사용자가 없다");
  user.status = "deleted";
  const error = await service
    .update(admin, otherId, {
      relationships: { roles: { data: [{ type: "roles", id: customId }] } },
    })
    .catch((error: unknown) => error);
  expect(error).toMatchObject({ init: { status: 409, code: "resource.conflict" } });
  expect(error).toHaveProperty("init");
  expect((error as { init: object }).init).not.toHaveProperty("source");
  expect(f.state.assignments).toContainEqual({ userId: otherId, roleId: memberId });
  expect(f.state.audits).toEqual([]);
  expect(f.events).toEqual([]);
});
it("관리 요청의 탈퇴 상태는 422와 status 포인터로 거절한다", async () => {
  const { service } = setup();
  await expect(
    service.update(admin, otherId, { attributes: { status: "deleted" } }),
  ).rejects.toMatchObject({
    init: {
      status: 422,
      code: "validation.invalid_choice",
      source: { pointer: "/data/attributes/status" },
    },
  });
});
it.each(["탈퇴", "없음"])(
  "대상이 %s이어도 탈퇴 상태 요청은 조회 전에 Promise로 422를 거절한다",
  async (target) => {
    const { f, service } = setup();
    const user = f.state.users.find((u) => u.id === otherId);
    if (!user) throw new Error("대상 사용자가 없다");
    user.status = "deleted";
    const before = structuredClone(f.state);
    const result = service.update(admin, target === "탈퇴" ? otherId : customId, {
      attributes: { status: "deleted" },
    });
    expect(result).toBeInstanceOf(Promise);
    await expect(result).rejects.toMatchObject({
      init: {
        status: 422,
        code: "validation.invalid_choice",
        source: { pointer: "/data/attributes/status" },
      },
    });
    expect(f.trace).toEqual([]);
    expect(f.state).toEqual(before);
    expect(f.events).toEqual([]);
  },
);
it("없는 사용자에 대한 유효한 관리 요청은 404다", async () => {
  const { f, service } = setup();
  const before = structuredClone(f.state);
  const error = await service
    .update(admin, customId, { attributes: { status: "active" } })
    .catch((error: unknown) => error);
  expect(error).toMatchObject({ init: { status: 404, code: "resource.not_found" } });
  expect((error as { init: object }).init).not.toHaveProperty("source");
  expect(f.state).toEqual(before);
  expect(f.events).toEqual([]);
});
it("목록은 검색과 역할과 상태 필터와 정렬과 페이지와 roles include를 적용한다", async () => {
  const { service } = setup();
  const q = {
    ...query(),
    filter: { q: "MEMBER", role: memberId, status: "active" },
    sort: [{ field: "email", descending: true }],
    include: ["roles"],
    fields: { users: ["email", "roles"], roles: ["name"] },
    page: { number: 1, size: 1 },
  };
  expect(await service.list(admin, q, "filter[q]=MEMBER&filter[role]=" + memberId)).toMatchObject({
    data: [{ id: otherId, attributes: { email: "member@example.test" } }],
    included: [{ id: memberId, attributes: { name: "member" } }],
    meta: { page: { total: 1, totalPages: 1 } },
  });
});
it("조회는 없는 사용자를 404로 응답한다", async () => {
  const { service } = setup();
  await expect(service.get(admin, customId, query())).rejects.toMatchObject({
    init: { status: 404, code: "resource.not_found" },
  });
});
const password = "admin-created-password"; // betterleaks:allow 사유: 단위 시험의 가짜 비밀번호다
const fileId = "01900000-0000-7000-8000-000000000006";
const missingId = "01900000-0000-7000-8000-000000000099";
const looseId = "01900000-0000-7000-8000-000000000007";
const coverId = "01900000-0000-7000-8000-000000000008";
const creation = (attributes: object, roleIds?: string[]) => ({
  type: "users" as const,
  attributes: { email: "new@example.test", password, ...attributes },
  ...(roleIds === undefined
    ? {}
    : {
        relationships: { roles: { data: roleIds.map((id) => ({ type: "roles" as const, id })) } },
      }),
});
it("create makes a verified active member and audits user.created", async () => {
  const { f, service } = setup();
  const doc = await service.create(admin, creation({ name: "새 회원" }), "en-US,en;q=0.9");
  expect(doc.data).toMatchObject({
    type: "users",
    attributes: { email: "new@example.test", name: "새 회원", locale: "en", status: "active" },
    relationships: { roles: { data: [{ type: "roles", id: memberId }] } },
  });
  const stored = f.state.users.find((u) => u.id === doc.data.id);
  expect(stored?.emailVerifiedAt).toBeInstanceOf(Date);
  expect(stored?.passwordHash).toMatch(/^\$argon2id\$/);
  expect(f.state.audits).toMatchObject([
    { action: "user.created", actorUserId: uid, targetType: "users", targetId: doc.data.id },
  ]);
  // 만들기는 역할 변경 감사나 me.updated·재검사를 내지 않는다.
  expect(f.events).toEqual([]);
});
it("create normalizes the email and rejects a case-only duplicate", async () => {
  const { f, service } = setup();
  const doc = await service.create(admin, creation({ email: " New@Example.TEST " }, []));
  expect(doc.data.attributes).toMatchObject({
    email: "new@example.test",
    name: null,
    locale: "ko",
  });
  expect(doc.data.relationships).toMatchObject({ roles: { data: [] } });
  const error = await service
    .create(admin, creation({ email: "NEW@example.test" }))
    .catch((error: unknown) => error);
  expect(error).toMatchObject({
    init: {
      status: 422,
      code: "validation.already_taken",
      source: { pointer: "/data/attributes/email" },
    },
  });
  expect(f.state.users).toHaveLength(3);
  expect(f.state.audits.map((a) => a.action)).toEqual(["user.created"]);
});
it("create rejects a role beyond the actor's permissions with 403 before a taken email", async () => {
  const { f, service } = setup();
  const limited = { ...admin, permissions: new Set(["users:manage"] as const) };
  const before = structuredClone(f.state);
  for (const email of ["new@example.test", "member@example.test"])
    await expect(service.create(limited, creation({ email }, [adminId]))).rejects.toMatchObject({
      init: { status: 403, code: "permission.denied" },
    });
  expect(f.state).toEqual(before);
});
it("create rejects an unknown role with 404 at its pointer before escalation", async () => {
  const { f, service } = setup();
  const limited = { ...admin, permissions: new Set(["users:manage"] as const) };
  const before = structuredClone(f.state);
  for (const unknown of [missingId, "bad-role"])
    await expect(service.create(limited, creation({}, [adminId, unknown]))).rejects.toMatchObject({
      init: {
        status: 404,
        code: "resource.not_found",
        source: { pointer: "/data/relationships/roles/data/1" },
      },
    });
  expect(f.state).toEqual(before);
});
it("delete anonymizes the user, revokes sessions, removes unreferenced files and audits", async () => {
  const { f, service } = setup();
  const target = f.state.users.find((u) => u.id === otherId);
  if (!target) throw new Error("대상 사용자가 없다");
  Object.assign(target, { avatarFileId: fileId, passwordHash: "fixture-hash" });
  // 아바타와 어디에도 붙지 않은 파일은 지우고 글 표지는 남긴다. 다른 사용자의 파일은 그대로다.
  f.state.files.push(
    { id: fileId, key: "avatar", ownerId: otherId, detachedAt: null },
    { id: looseId, key: "loose", ownerId: otherId, detachedAt: null },
    { id: coverId, key: "cover", ownerId: otherId, detachedAt: null },
    { id: missingId, key: "mine", ownerId: uid, detachedAt: null },
  );
  f.state.posts.push({ id: "post", coverImageId: coverId });
  await expect(service.delete(admin, otherId)).resolves.toBeUndefined();
  expect(f.state.users.find((u) => u.id === otherId)).toMatchObject({
    status: "deleted",
    email: null,
    name: null,
    passwordHash: null,
    avatarFileId: null,
  });
  expect(f.state.assignments.filter((a) => a.userId === otherId)).toEqual([]);
  expect(f.state.sessions.map((s) => s.revokedReason)).toEqual([
    "account_deleted",
    "account_deleted",
  ]);
  expect(f.state.files).toMatchObject([
    { id: coverId, key: "cover", ownerId: otherId, detachedAt: null },
    { id: missingId, key: "mine", ownerId: uid, detachedAt: null },
  ]);
  expect(f.removedObjects.sort()).toEqual(["avatar", "loose"]);
  expect(f.state.audits).toMatchObject([
    { action: "user.deleted", actorUserId: uid, targetType: "users", targetId: otherId },
  ]);
  expect(f.events).toContainEqual({
    name: "session.revoked",
    rooms: ["user:" + otherId],
    payload: { meta: { reason: "account_deleted" } },
  });
});
it("delete blocks a missing user 404, a deleted user 409, self 403, then a stronger user 403", async () => {
  const { f, service } = setup();
  // 대상 uid는 마지막 활성 admin이다. 권한이 작은 관리자에게는 422보다 403이 먼저다.
  const limited = { ...admin, userId: otherId, permissions: new Set(["users:manage"] as const) };
  const before = structuredClone(f.state);
  await expect(service.delete(limited, missingId)).rejects.toMatchObject({
    init: { status: 404, code: "resource.not_found" },
  });
  await expect(service.delete(admin, uid)).rejects.toMatchObject({
    init: { status: 403, code: "permission.denied" },
  });
  await expect(service.delete(limited, uid)).rejects.toMatchObject({
    init: { status: 403, code: "permission.denied" },
  });
  expect(f.state).toEqual(before);
  await service.delete(admin, otherId);
  const error = await service.delete(admin, otherId).catch((error: unknown) => error);
  expect(error).toMatchObject({
    init: {
      status: 409,
      code: "resource.conflict",
      detail: `User ${otherId} has left and cannot be changed.`,
    },
  });
  expect(f.state.audits.map((a) => a.action)).toEqual(["user.deleted"]);
});
it("delete and update treat the actor's own id in upper case as self with 403", async () => {
  const { f, service } = setup();
  // 다른 활성 admin(uid)이 있어 422에 걸리지 않아도 대문자로 쓴 자기 id는 403이다.
  const selfId = "01900000-0000-7000-8000-00000000abcd";
  const actor = { ...admin, userId: selfId };
  const source = f.state.users.find((u) => u.id === uid);
  if (!source) throw new Error("관리자가 없다");
  f.state.users.push({ ...source, id: selfId, email: "self@example.test" });
  f.state.assignments.push({ userId: selfId, roleId: adminId });
  const before = structuredClone(f.state);
  await expect(service.delete(actor, selfId.toUpperCase())).rejects.toMatchObject({
    init: { status: 403, code: "permission.denied" },
  });
  await expect(
    service.update(actor, selfId.toUpperCase(), { attributes: { status: "deactivated" } }),
  ).rejects.toMatchObject({ init: { status: 403, code: "permission.denied" } });
  expect(f.state).toEqual(before);
});
it("delete keeps the last active admin with 422", async () => {
  const { f, service } = setup();
  // 자기 삭제와 권한 검사의 403을 통과하도록 다른 사용자가 일반 역할로 같은 실제 권한을 가진다.
  const role = f.state.roles.find((r) => r.id === customId);
  if (!role) throw new Error("관리 역할이 없다");
  role.permissions = [...admin.permissions];
  f.state.assignments.push({ userId: otherId, roleId: customId });
  const before = structuredClone(f.state);
  await expect(service.delete({ ...admin, userId: otherId }, uid)).rejects.toMatchObject({
    init: { status: 422, code: "role.last_admin_protected" },
  });
  expect(f.state).toEqual(before);
  expect(f.events).toEqual([]);
});
