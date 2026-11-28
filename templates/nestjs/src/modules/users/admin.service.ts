import { Inject, Injectable } from "@nestjs/common";
import { z } from "zod";
import { UnitOfWork, type Tx } from "../../core/db/unit-of-work.js";
import { advisoryXactLock } from "../../core/db/locks.js";
import { ApiError } from "../../core/jsonapi/errors.js";
import { IncludeRegistry } from "../../core/jsonapi/include.js";
import {
  collectionDocument,
  sparseResource,
  type ResourceObject,
} from "../../core/jsonapi/document.js";
import type { ParsedQuery } from "../../core/jsonapi/query.js";
import type { Principal } from "../../core/security/principal.js";
import { ControlChannel } from "../../core/realtime/control-channel.js";
import { recordAudit } from "../../core/audit/record.js";
import { RolesRepository } from "../roles/index.js";
import { hashPassword } from "../../core/security/passwords.js";
import { normalizeEmail } from "../../core/security/identifier.js";
import { isUniqueViolation } from "../../core/db/errors.js";
import { AuthRepository, SessionsService, registrationLocale } from "../auth/index.js";
import { UsersRepository, type UserRecord } from "./repository.js";
import { MeService } from "./me.service.js";
import { assertNotLastActiveAdmin } from "./anonymize.js";
import { publishMeUpdated } from "./events.js";
import { canGrant } from "./escalation.js";
import type { userCreateDocumentSchema, userUpdateDocumentSchema } from "./schemas.js";
type Update = Pick<
  z.infer<typeof userUpdateDocumentSchema>["data"],
  "attributes" | "relationships"
>;
type Creation = Pick<
  z.infer<typeof userCreateDocumentSchema>["data"],
  "attributes" | "relationships"
>;
type RoleReference = { type: "roles"; id: string };
const notFound = () =>
  new ApiError({ status: 404, code: "resource.not_found", title: "사용자가 없다" });
@Injectable()
export class UsersAdminService {
  constructor(
    @Inject(UnitOfWork) private readonly unit: UnitOfWork,
    @Inject(UsersRepository) private readonly users: UsersRepository,
    @Inject(RolesRepository) private readonly roles: RolesRepository,
    @Inject(SessionsService) private readonly sessions: SessionsService,
    @Inject(ControlChannel) private readonly control: ControlChannel,
    @Inject(IncludeRegistry) private readonly includes: IncludeRegistry,
    @Inject(AuthRepository) private readonly auth: AuthRepository,
    @Inject(MeService) private readonly me: MeService,
  ) {}
  list(principal: Principal, query: ParsedQuery, search: string) {
    return this.unit.run(async (tx) => {
      const { rows, total } = await this.users.list(tx, query);
      const primary = rows.map((u) => this.users.resource(u));
      const included = await this.included(tx, principal, primary, query);
      return collectionDocument(
        primary.map((r) => sparseResource(r, query.fields.users)),
        {
          total,
          page: query.page,
          path: "/api/v1/users",
          search,
          ...(included === undefined ? {} : { included }),
        },
      );
    });
  }
  get(principal: Principal, id: string, query: ParsedQuery) {
    return this.unit.run(async (tx) => {
      const data = this.users.resource(await this.current(tx, id));
      const included = await this.included(tx, principal, [data], query);
      return {
        data: sparseResource(data, query.fields.users),
        ...(included === undefined ? {} : { included }),
      };
    });
  }
  update(principal: Principal, id: string, input: Update) {
    return this.unit.run(async (tx, afterCommit) => {
      const status = input.attributes?.status;
      if (status === "deleted")
        throw new ApiError({
          status: 422,
          code: "validation.invalid_choice",
          title: "탈퇴 상태는 관리 작업으로 바꿀 수 없다",
          source: { pointer: "/data/attributes/status" },
        });
      // 관리 변경과 탈퇴의 잠금 순서를 맞추고 마지막 admin 판정을 직렬화한다.
      await advisoryXactLock(tx, "role:admin");
      await this.users.lock(tx, id);
      const user = await this.current(tx, id);
      if (user.status === "deleted")
        throw new ApiError({
          status: 409,
          code: "resource.conflict",
          title: "탈퇴한 사용자는 관리 작업으로 바꿀 수 없다",
        });
      // 경로 id는 대문자일 수 있으므로 저장된 id로 자기 자신을 가린다.
      if (
        user.id === principal.userId ||
        !canGrant(principal.permissions, await this.roles.permissionsOf(tx, id))
      )
        throw new ApiError({
          status: 403,
          code: "permission.denied",
          title: "자신이나 자신에게 없는 권한을 가진 사용자는 고칠 수 없다",
        });
      const requested = input.relationships?.roles;
      const ids =
        requested === undefined ? undefined : [...new Set(requested.data.map((r) => r.id))];
      const roles =
        requested === undefined
          ? undefined
          : await this.grantableRoles(tx, principal, requested.data);
      const rolesChanged =
        ids !== undefined &&
        (ids.length !== user.roles.length ||
          ids.some((roleId) => !user.roles.some((r) => r.roleId === roleId)));
      const statusChanged = status !== undefined && status !== user.status;
      const removesAdmin = rolesChanged && !roles?.some((r) => r.system && r.name === "admin");
      if (removesAdmin || (statusChanged && status === "deactivated"))
        await assertNotLastActiveAdmin(tx, id);
      const changed: ("roles" | "status")[] = [];
      if (rolesChanged && roles) {
        await this.roles.replaceRoles(
          tx,
          id,
          roles.map((r) => r.name),
        );
        await recordAudit(tx, {
          action: "user.roles_changed",
          actorUserId: principal.userId,
          target: { type: "users", id },
          meta: {
            added: roles
              .filter((r) => !user.roles.some((held) => held.roleId === r.id))
              .map((r) => r.name)
              .sort(),
            removed: (
              await this.roles.findIds(
                tx,
                user.roles.filter((held) => !ids.includes(held.roleId)).map((held) => held.roleId),
              )
            )
              .map((r) => r.name)
              .sort(),
          },
        });
        changed.push("roles");
      }
      if (statusChanged) {
        await this.users.updateStatus(tx, id, status);
        if (status === "deactivated")
          await this.sessions.revokeForDeactivation(tx, afterCommit, id, new Date());
        await recordAudit(tx, {
          action: status === "active" ? "user.reactivated" : "user.deactivated",
          actorUserId: principal.userId,
          target: { type: "users", id },
        });
        changed.push("status");
      }
      publishMeUpdated(afterCommit, id, changed);
      if (changed.length) afterCommit(() => this.control.publishRecheck(id));
      return { data: this.users.resource(await this.current(tx, id)) };
    });
  }
  /**
   * 관리자가 이메일이 인증된 활성 사용자를 만든다. 인증 메일은 보내지 않는다. 막는 순서는 없는 역할 404 →
   * 내 권한을 넘는 역할 403 → 이미 쓰는 이메일 422다. roles를 생략하면 member(권한 상승 검사 없음), 빈
   * 배열이면 역할이 없다. 역할 변경 감사나 me.updated는 남기지 않는다.
   */
  async create(principal: Principal, input: Creation, acceptLanguage?: string) {
    const { email, password, name, locale } = input.attributes;
    const passwordHash = await hashPassword(password);
    try {
      return await this.unit.run(async (tx) => {
        const requested = input.relationships?.roles;
        const roles =
          requested === undefined
            ? undefined
            : await this.grantableRoles(tx, principal, requested.data);
        const user = await this.auth.create(tx, {
          email: normalizeEmail(email),
          passwordHash,
          name: name ?? null,
          locale: locale ?? registrationLocale(acceptLanguage),
          emailVerifiedAt: new Date(),
        });
        // 검사한 역할을 id로 준다. 이름으로 다시 찾으면 그사이 이름이 바뀐 역할이 들어간다.
        if (roles === undefined) await this.roles.assign(tx, user.id, ["member"]);
        else
          await this.roles.assignIds(
            tx,
            user.id,
            roles.map((role) => role.id),
          );
        await recordAudit(tx, {
          action: "user.created",
          actorUserId: principal.userId,
          target: { type: "users", id: user.id },
        });
        return { data: this.users.resource(await this.current(tx, user.id)) };
      });
    } catch (error) {
      if (isUniqueViolation(error, "email"))
        throw new ApiError({
          status: 422,
          code: "validation.already_taken",
          title: "Email is already taken",
          source: { pointer: "/data/attributes/email" },
        });
      throw error;
    }
  }
  /**
   * 관리자가 사용자를 탈퇴시킨다. 막는 순서는 없는 사용자 404 → 탈퇴한 사용자 409 → 자기 자신 403 → 나보다
   * 권한이 큰 사용자 403 → 마지막 활성 admin 422다. 통과하면 DELETE /me와 같은 단계를 밟는다(최근 로그인
   * 검사는 없다). 감사 로그 user.deleted의 행위자는 관리자다.
   */
  delete(principal: Principal, id: string): Promise<void> {
    return this.unit.run(async (tx, afterCommit) => {
      // 관리 변경·탈퇴와 같은 순서로 보호 잠금을 얻고 사용자 행을 잠근다.
      await advisoryXactLock(tx, "role:admin");
      await this.users.lock(tx, id);
      const user = await this.current(tx, id);
      if (user.status === "deleted")
        throw new ApiError({
          status: 409,
          code: "resource.conflict",
          title: "탈퇴한 사용자는 관리 작업으로 바꿀 수 없다",
          detail: `User ${id} has left and cannot be changed.`,
        });
      if (user.id === principal.userId)
        throw new ApiError({
          status: 403,
          code: "permission.denied",
          title: "자신은 지울 수 없다. 탈퇴는 DELETE /me로 한다",
        });
      if (!canGrant(principal.permissions, await this.roles.permissionsOf(tx, id)))
        throw new ApiError({
          status: 403,
          code: "permission.denied",
          title: "자신에게 없는 권한을 가진 사용자는 지울 수 없다",
        });
      await assertNotLastActiveAdmin(tx, id);
      await this.me.deleteAccount(tx, afterCommit, user, principal.userId);
    });
  }
  /** 관계의 역할을 찾는다. 없는 역할 404(pointer는 그 항목) → 내 권한을 넘는 역할 403 순서다. */
  private async grantableRoles(tx: Tx, principal: Principal, data: readonly RoleReference[]) {
    const ids = [...new Set(data.map((r) => r.id))];
    const roles = await this.roles.findIds(
      tx,
      ids.filter((roleId) => z.regexes.uuid().test(roleId)),
    );
    for (const [index, reference] of data.entries())
      if (!roles.some((role) => role.id === reference.id))
        throw new ApiError({
          status: 404,
          code: "resource.not_found",
          title: "지정한 역할이 없다",
          source: { pointer: `/data/relationships/roles/data/${String(index)}` },
        });
    if (roles.some((r) => !canGrant(principal.permissions, this.roles.permissions(r))))
      throw new ApiError({
        status: 403,
        code: "permission.denied",
        title: "자신에게 없는 권한은 부여할 수 없다",
      });
    return roles;
  }
  private async current(tx: Tx, id: string): Promise<UserRecord> {
    const user = await this.users.find(tx, id);
    if (!user) throw notFound();
    return user;
  }
  private async included(
    tx: Tx,
    principal: Principal,
    primary: ResourceObject[],
    query: ParsedQuery,
  ) {
    if (!query.include.length) return undefined;
    return (await this.includes.load(tx, query.include, primary, principal)).map((r) =>
      sparseResource(r, query.fields[r.type]),
    );
  }
}
