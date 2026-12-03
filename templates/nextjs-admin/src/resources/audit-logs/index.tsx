import { resourceIcons, type ResourceProps } from "@/admin";
import { AuditLogList } from "./AuditLogList";
import { AuditLogShow } from "./AuditLogShow";

export { auditLogsDeclaration } from "./resource";

export const auditLogs: ResourceProps = {
  name: "audit-logs",
  list: AuditLogList,
  show: AuditLogShow,
  recordRepresentation: "action",
  icon: resourceIcons.history,
  options: { group: "system" },
};
