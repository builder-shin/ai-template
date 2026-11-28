import type { GetListParams, Identifier, RaRecord } from "ra-core";
import { relationKey, type ResourceDeclaration } from "../resource";

type Linkage = { type: string; id: string };

export interface JsonApiResource {
  id: string;
  attributes?: object;
  relationships?: Record<string, { data?: unknown }>;
  meta?: object;
}

export interface JsonApiDocument {
  data: {
    type: string;
    id?: string;
    attributes?: Record<string, unknown>;
    relationships?: Record<string, { data: Linkage | Linkage[] | null }>;
  };
}

const plain = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

/** JSON 값(원시값·배열·평범한 객체)의 구조가 같은지 본다. 수정 문서의 바뀐 필드 판정에 쓴다. */
export function jsonEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((item, index) => jsonEqual(item, b[index]));
  }
  if (!plain(a) || !plain(b)) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) => Object.hasOwn(b, key) && jsonEqual(a[key], b[key]));
}

const linkageId = (value: unknown) => (plain(value) ? value.id : value);

export function toRecord(resource: JsonApiResource): RaRecord {
  const record: RaRecord = { ...resource.attributes, id: resource.id };
  // files의 meta.downloadUrl처럼 화면이 쓰는 리소스 meta를 남긴다(D8).
  if (resource.meta) record.meta = resource.meta;
  for (const [name, relationship] of Object.entries(resource.relationships ?? {})) {
    if (!("data" in relationship)) continue;
    const { data } = relationship;
    record[relationKey(name, Array.isArray(data))] = Array.isArray(data)
      ? data.map(linkageId)
      : data === null
        ? null
        : linkageId(data);
  }
  return record;
}

export function toDocument(
  declaration: ResourceDeclaration,
  data: Partial<RaRecord>,
  previousData?: RaRecord,
  id?: Identifier,
): JsonApiDocument {
  const relations = Object.entries(declaration.relationships ?? {}).map(
    ([name, { type, many }]) => ({ name, type, key: relationKey(name, many === true) }),
  );
  const attributes: Record<string, unknown> = {};
  const relationships: NonNullable<JsonApiDocument["data"]["relationships"]> = {};
  // id가 없으면 생성 문서다. 생성·수정 전용 키를 나눠 계약 밖 속성(PATCH의 password 등)을 보내지 않는다(D9).
  const keys = [
    ...declaration.writable,
    ...((id === undefined ? declaration.createOnly : declaration.updateOnly) ?? []),
  ];
  for (const key of keys) {
    const value = data[key];
    if (value === undefined) continue;
    if (previousData && jsonEqual(value, previousData[key])) continue;
    const relation = relations.find((item) => item.key === key);
    if (!relation) attributes[key] = value;
    else
      relationships[relation.name] = {
        data: Array.isArray(value)
          ? value.map((item) => ({ type: relation.type, id: String(item) }))
          : value === null
            ? null
            : { type: relation.type, id: String(value) },
      };
  }
  return {
    data: {
      type: declaration.name,
      ...(id === undefined ? {} : { id: String(id) }),
      ...(Object.keys(attributes).length ? { attributes } : {}),
      ...(Object.keys(relationships).length ? { relationships } : {}),
    },
  };
}

// 계약의 날짜 필터는 date-time이다. Date의 String()은 시간대 이름이 든 문장이라 400이 된다(D13).
const filterValue = (value: unknown) => (value instanceof Date ? value.toISOString() : value);

export function listQuery(
  declaration: ResourceDeclaration,
  params: Pick<GetListParams, "pagination" | "sort" | "filter">,
): URLSearchParams {
  const query = new URLSearchParams();
  if (params.pagination) {
    query.set("page[number]", String(params.pagination.page));
    query.set("page[size]", String(params.pagination.perPage));
  }
  const { sort } = params;
  if (sort && declaration.sort.includes(sort.field))
    query.set("sort", `${sort.order === "DESC" ? "-" : ""}${sort.field}`);
  for (const [key, value] of Object.entries((params.filter ?? {}) as Record<string, unknown>)) {
    const contractKey = declaration.filters[key];
    if (contractKey === undefined || value === undefined || value === null || value === "")
      continue;
    query.set(
      `filter[${contractKey}]`,
      Array.isArray(value) ? value.map(filterValue).join(",") : String(filterValue(value)),
    );
  }
  return query;
}
