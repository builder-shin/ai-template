import type { ResourceProps } from "@/admin";

export { usersDeclaration } from "./resource";

// 화면 없이 참조 표시만 한다(D12). 화면은 M2에서 더한다.
export const users: ResourceProps = {
  name: "users",
  recordRepresentation: (record) => record.name ?? record.email ?? record.id,
};
