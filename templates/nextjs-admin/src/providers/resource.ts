import type { PermissionCode } from "./identity";

export type AccessAction = "list" | "show" | "create" | "edit" | "delete" | "export";

/** ra-core 리소스 하나와 계약 API의 대응. 선언에 없는 정렬·필터 키는 보내지 않는다(D7). */
export interface ResourceDeclaration {
  /** ra-core 리소스 이름 = JSON:API type = /bff/api/<name> */
  readonly name: string;
  /** 계약 x-jsonapi-sort의 부분집합 */
  readonly sort: readonly string[];
  /** ra 필터 키 → filter[<값>] */
  readonly filters: Readonly<Record<string, string>>;
  readonly relationships?: Readonly<
    Record<string, { readonly type: string; readonly many?: true }>
  >;
  /** 생성·수정에 보내는 속성과 펼친 관계 키 */
  readonly writable: readonly string[];
  /** 생성(POST)에만 보내는 키. 계약의 생성·수정 속성이 다를 때 쓴다(D9) */
  readonly createOnly?: readonly string[];
  /** 수정(PATCH)에만 보내는 키(D9) */
  readonly updateOnly?: readonly string[];
  readonly access: Readonly<Partial<Record<AccessAction, readonly PermissionCode[]>>>;
}

export function defineResource<const T extends ResourceDeclaration>(declaration: T): T {
  return declaration;
}

/** 관계 이름을 레코드 키로 바꾼다(D8): author → authorId, roles → roleIds. */
export function relationKey(name: string, many: boolean): string {
  return many ? `${name.replace(/s$/, "")}Ids` : `${name}Id`;
}
