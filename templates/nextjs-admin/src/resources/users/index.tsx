import { resourceIcons, type ResourceProps } from "@/admin";
import { UserCreate } from "./UserCreate";
import { UserEdit } from "./UserEdit";
import { UserList } from "./UserList";
import { UserShow } from "./UserShow";

export { usersDeclaration } from "./resource";

export const users: ResourceProps = {
  name: "users",
  list: UserList,
  show: UserShow,
  edit: UserEdit,
  create: UserCreate,
  recordRepresentation: (record) => record.name ?? record.email ?? record.id,
  icon: resourceIcons.users,
  options: { group: "users" },
};
