// 계약 AuditLogAction의 값이다. 두 백엔드는 이 목록 밖의 값을 쓰지 않는다.
const actions = [
  "session.login_succeeded",
  "session.login_failed",
  "session.all_revoked",
  "user.password_changed",
  "user.password_reset",
  "user.roles_changed",
  "user.deactivated",
  "user.reactivated",
  "user.deleted",
  "user.created",
  "role.created",
  "role.updated",
  "role.deleted",
  "post.deleted_by_admin",
] as const;

export const actionChoices = actions.map((id) => ({
  id,
  name: `resources.audit-logs.action.${id}`,
}));

/** 계약 AuditLogTargetType. 화면은 이 값일 때만 대상 상세로 잇는다. */
export const targetTypeChoices = (["users", "roles", "posts"] as const).map((id) => ({
  id,
  name: `resources.audit-logs.targetType.${id}`,
}));

export const noTargetKey = "resources.audit-logs.noTarget";

/**
 * ra DateTimeInput은 시간대 없는 지역 시각 `YYYY-MM-DDTHH:mm`을 낸다. 계약 filter[createdFrom/To]는
 * date-time이라 브라우저 시간대로 읽어 UTC ISO로 보낸다(D13). 읽을 수 없는 값도 null이다.
 */
export function toIsoDateTime(value: string): string | null {
  if (value === "") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
