import type { ResourceProps } from "@/admin";
import { defineResource } from "@/providers/resource";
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
const files: ResourceProps = { name: "files", recordRepresentation: "filename" };

export const declarations = [postsDeclaration, usersDeclaration, filesDeclaration];
export { files, posts, users };
