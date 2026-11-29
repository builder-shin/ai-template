import type { components } from "@/lib/api/schema";

export type PermissionCode = components["schemas"]["PermissionCode"];

/** /bff/session이 브라우저에 주는 사용자 정보. 토큰은 담지 않는다. */
export interface AdminIdentity {
  id: string;
  email: string | null;
  name: string | null;
  locale: "ko" | "en";
  permissions: PermissionCode[];
}
