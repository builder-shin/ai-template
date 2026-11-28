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
    // 만든 뒤 ra 기본 redirect는 편집 화면이라 그 읽기 권한도 요구한다. 역할 선택(roles:read)은 비워도 된다.
    create: ["users:read", "users:manage"],
    // 편집 화면은 getOne(GET {id})으로 레코드를 읽는다.
    edit: ["users:read", "users:manage"],
    delete: ["users:manage"],
  },
});
