import { defineResource } from "@/providers/resource";

// permissions는 관계가 아니라 권한 코드 배열 속성이다(D18).
export const rolesDeclaration = defineResource({
  name: "roles",
  sort: ["name", "createdAt"],
  filters: { q: "q", id: "id" },
  writable: ["name", "description", "permissions"],
  access: {
    list: ["roles:read"],
    show: ["roles:read"],
    export: ["roles:read"],
    // 만들기·편집 화면은 권한 목록(Permissions_list, roles:read)을 읽는다.
    create: ["roles:read", "roles:manage"],
    // 편집 화면은 getOne(GET {id})으로 레코드를 읽는다.
    edit: ["roles:read", "roles:manage"],
    delete: ["roles:manage"],
  },
});
