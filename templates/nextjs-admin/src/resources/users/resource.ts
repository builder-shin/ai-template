import { defineResource } from "@/providers/resource";

export const usersDeclaration = defineResource({
  name: "users",
  sort: ["createdAt", "name", "email"],
  filters: { q: "q", status: "status", id: "id" },
  relationships: { roles: { type: "roles", many: true } },
  writable: [],
  access: { list: ["users:read"], show: ["users:read"] },
});
