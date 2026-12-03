import { resourceIcons, type ResourceProps } from "@/admin";
import { RoleCreate } from "./RoleCreate";
import { RoleEdit } from "./RoleEdit";
import { RoleList } from "./RoleList";
import { RoleShow } from "./RoleShow";

export { rolesDeclaration } from "./resource";

export const roles: ResourceProps = {
  name: "roles",
  list: RoleList,
  show: RoleShow,
  edit: RoleEdit,
  create: RoleCreate,
  recordRepresentation: "name",
  icon: resourceIcons.shield,
  options: { group: "users" },
};
