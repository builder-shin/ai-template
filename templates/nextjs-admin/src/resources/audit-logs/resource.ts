import { defineResource } from "@/providers/resource";

export const auditLogsDeclaration = defineResource({
  name: "audit-logs",
  sort: ["createdAt"],
  filters: {
    actorId: "actor",
    action: "action",
    targetType: "targetType",
    createdFrom: "createdFrom",
    createdTo: "createdTo",
  },
  relationships: { actor: { type: "users" } },
  // 감사 로그는 백엔드만 쓰고 API로는 읽기만 한다.
  writable: [],
  access: { list: ["audit-logs:read"], show: ["audit-logs:read"], export: ["audit-logs:read"] },
});
