import { defineResource } from "@/providers/resource";

export const usersDeclaration = defineResource({
  name: "users",
  sort: ["createdAt", "name", "email"],
  filters: { q: "q", status: "status", role: "role", id: "id" },
  relationships: { roles: { type: "roles", many: true }, avatar: { type: "files" } },
  writable: ["roleIds"],
  // 계약은 생성과 수정의 속성이 다르다. 비밀번호는 생성에만 보낸다(D9).
  createOnly: ["email", "password", "name", "locale"],
  updateOnly: ["status"],
  access: {
    list: ["users:read"],
    show: ["users:read"],
    export: ["users:read"],
    create: ["users:manage"],
    // 편집 화면은 getOne(GET {id})으로 레코드를 읽는다.
    edit: ["users:read", "users:manage"],
    delete: ["users:manage"],
  },
});
