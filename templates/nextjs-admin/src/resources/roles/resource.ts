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
    create: ["roles:manage"],
    edit: ["roles:manage"],
    delete: ["roles:manage"],
  },
});
