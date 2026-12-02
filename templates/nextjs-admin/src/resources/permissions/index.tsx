import { resourceIcons, type ResourceProps } from "@/admin";
import { PermissionList } from "./PermissionList";
import { PermissionShow } from "./PermissionShow";

export { permissionsDeclaration } from "./resource";

export const permissions: ResourceProps = {
  name: "permissions",
  list: PermissionList,
  show: PermissionShow,
  recordRepresentation: (record) => record.description ?? record.id,
  icon: resourceIcons.key,
  options: { group: "users" },
};
