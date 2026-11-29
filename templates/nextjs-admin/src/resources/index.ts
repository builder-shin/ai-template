import type { ResourceProps } from "@/admin";
import type { ResourceDeclaration } from "@/providers/resource";
import { auditLogs, auditLogsDeclaration } from "./audit-logs";
import { files, filesDeclaration } from "./files";
import { permissions, permissionsDeclaration } from "./permissions";
import { posts, postsDeclaration } from "./posts";
import { roles, rolesDeclaration } from "./roles";
import { users, usersDeclaration } from "./users";

/** dataProvider·authProvider가 읽는 선언. 새 리소스는 여기와 resources에 하나씩 더한다(D10). */
export const declarations: ResourceDeclaration[] = [
  postsDeclaration,
  usersDeclaration,
  rolesDeclaration,
  permissionsDeclaration,
  filesDeclaration,
  auditLogsDeclaration,
];

/** admin-app.tsx가 차례로 <Resource>로 그린다. 메뉴 순서다. */
export const resources: ResourceProps[] = [posts, users, roles, permissions, files, auditLogs];
