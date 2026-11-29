import { defineResource } from "@/providers/resource";

// 코드에 정의된 권한이다. id는 권한 코드(예: posts:manage)이고 읽기만 한다.
export const permissionsDeclaration = defineResource({
  name: "permissions",
  sort: ["id"],
  filters: { id: "id" },
  writable: [],
  access: { list: ["roles:read"], show: ["roles:read"] },
});
