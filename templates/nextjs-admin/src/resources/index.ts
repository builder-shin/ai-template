import type { ResourceProps } from "@/admin";
import { defineResource, type ResourceDeclaration } from "@/providers/resource";
import { posts, postsDeclaration } from "./posts";
import { users, usersDeclaration } from "./users";

// 글 커버 이미지의 참조 전용 files다. 화면과 src/resources/files는 Task 23이 더한다.
// 계약 filter[id]는 files:read가 필요해 id 필터를 두지 않는다. getMany는 /files/{id}를 병렬로 부른다.
const filesDeclaration = defineResource({
  name: "files",
  sort: [],
  filters: {},
  relationships: { owner: { type: "users" } },
  writable: [],
  access: {},
});

// 사용자 역할의 참조 전용 roles다. 화면과 src/resources/roles는 Task 22가 더한다.
const rolesDeclaration = defineResource({
  name: "roles",
  sort: ["name", "createdAt"],
  filters: { q: "q", id: "id" },
  writable: [],
  access: { list: ["roles:read"], show: ["roles:read"] },
});

/** dataProvider·authProvider가 읽는 선언. 새 리소스는 여기와 resources에 하나씩 더한다(D10). */
export const declarations: ResourceDeclaration[] = [
  postsDeclaration,
  usersDeclaration,
  rolesDeclaration,
  filesDeclaration,
];

/** admin-app.tsx가 차례로 <Resource>로 그린다. 메뉴 순서다. */
export const resources: ResourceProps[] = [
  posts,
  users,
  { name: "roles", recordRepresentation: "name" },
  { name: "files", recordRepresentation: "filename" },
];
