import { relationKey } from "../../src/providers/resource";
import { GenerateError } from "./names";

export type Method = "GET" | "POST" | "PATCH" | "DELETE";
type Schema = {
  $ref?: string;
  type?: string;
  enum?: string[];
  items?: Schema;
  anyOf?: Schema[];
  properties?: Record<string, Schema>;
};
type Content = { content?: Record<string, { schema?: Schema }> };
type Operation = Content & {
  parameters?: { name: string }[];
  requestBody?: Content;
  responses?: Record<string, Content>;
  "x-jsonapi-sort"?: string[];
  "x-permission"?: string | string[];
};
export type OpenApi = {
  paths: Record<string, Record<string, Operation>>;
  components?: { schemas?: Record<string, Schema> };
};

/** BFF가 세션·인증 흐름으로 맡는 경로다. 브라우저 프록시에 열지 않는다(G13). */
export const bffOwned = [
  "POST /sessions",
  "* /sessions/current",
  "* /me",
  "* /session-revocations",
  "POST /registrations",
  "POST /password-changes",
  "POST /password-reset-requests",
  "POST /password-resets",
  "POST /email-verification-requests",
  "POST /email-verifications",
];

export function declarationFromContract(contract: OpenApi, name: string) {
  const resolve = (schema: Schema | undefined): Schema =>
    schema?.$ref
      ? resolve(contract.components?.schemas?.[schema.$ref.replace("#/components/schemas/", "")])
      : (schema ?? {});
  const schemaOf = (part: Content | undefined) =>
    resolve(Object.values(part?.content ?? {})[0]?.schema);
  const operation = (path: string, method: Method) =>
    bffOwned.some((owned) => owned === `${method} ${path}` || owned === `* ${path}`)
      ? undefined
      : contract.paths[`/api/v1${path}`]?.[method.toLowerCase()];
  const collection = `/${name}`;
  const item = `/${name}/{id}`;
  const list = operation(collection, "GET");
  if (!list) throw new GenerateError(`계약에 브라우저가 부를 GET /api/v1/${name}이 없다.`);

  /** 관계 객체 스키마의 data가 배열이면 복수 관계다. 대상 type은 식별자 스키마의 enum이다. */
  const relationOf = (schema: Schema) => {
    const data = resolve(resolve(schema).properties?.data);
    const many = data.type === "array";
    const target = resolve(
      many ? data.items : (data.anyOf?.find((s) => s.type !== "null") ?? data),
    );
    return { type: resolve(target.properties?.type).enum?.[0] ?? "", many };
  };
  const success = Object.entries(list.responses ?? {}).find(([code]) => code.startsWith("2"))?.[1];
  const resource = resolve(resolve(schemaOf(success).properties?.data).items);
  const relationships: Record<string, { type: string; many?: true }> = {};
  for (const [relation, schema] of Object.entries(
    resolve(resource.properties?.relationships).properties ?? {},
  )) {
    const { type, many } = relationOf(schema);
    relationships[relation] = many ? { type, many } : { type };
  }

  const filters: Record<string, string> = {};
  for (const { name: parameter } of list.parameters ?? []) {
    const filter = /^filter\[(.+)\]$/.exec(parameter)?.[1];
    if (!filter) continue;
    const toOne = relationships[filter] && !relationships[filter].many;
    filters[toOne ? relationKey(filter, false) : filter] = filter;
  }

  /** 요청 문서의 data.attributes 키와 펼친 관계 키(D8) */
  const writeKeys = (write: Operation | undefined) => {
    const data = resolve(schemaOf(write?.requestBody).properties?.data);
    return [
      ...Object.keys(resolve(data.properties?.attributes).properties ?? {}),
      ...Object.entries(resolve(data.properties?.relationships).properties ?? {}).map(
        ([relation, schema]) => relationKey(relation, relationOf(schema).many),
      ),
    ];
  };
  const created = writeKeys(operation(collection, "POST"));
  const updated = writeKeys(operation(item, "PATCH"));

  // GET 목록에 x-permission이 없으면 공개 읽기([])다. 쓰기에 없으면 키를 빼 canAccess가 거부한다(G14).
  const access: Partial<
    Record<"list" | "show" | "export" | "create" | "edit" | "delete", string[]>
  > = {};
  const review: string[] = [];
  for (const [action, path, method] of [
    ["list", collection, "GET"],
    ["show", item, "GET"],
    ["export", collection, "GET"],
    ["create", collection, "POST"],
    ["edit", item, "PATCH"],
    ["delete", item, "DELETE"],
  ] as const) {
    const target = operation(path, method);
    const where = `${method} /api/v1${path}`;
    // 계약에 없는 동작은 키를 빼 버튼이 405로 끝나지 않게 한다.
    if (!target) {
      review.push(`${action}: 브라우저가 부를 계약 동작이 없다(${where}). 화면과 버튼을 지운다.`);
      continue;
    }
    // 읽기는 그 동작의 x-permission을 먼저 보고, 없으면 GET 목록의 것을 쓴다.
    const permission =
      target["x-permission"] ?? (method === "GET" ? list["x-permission"] : undefined);
    if (permission !== undefined) access[action] = [permission].flat();
    else if (method === "GET") access[action] = [];
    else
      review.push(
        `${action}: x-permission이 없다(${where}). 권한 코드를 정하고 src/bff/routes.ts에 ${method}를 연다. 키가 없으면 canAccess가 거부한다.`,
      );
  }

  // 편집 화면은 레코드를 GET으로 읽고, 만들기는 저장 뒤 ra 기본 redirect로 편집 화면에 가므로 읽기 권한도
  // 함께 요구한다(GET {id}가 쓰기보다 엄격할 때 403 화면을 막는다).
  for (const action of ["create", "edit"] as const) {
    const codes = access[action];
    if (codes && access.show) access[action] = [...new Set([...access.show, ...codes])];
  }

  // access 키가 있는 동작만 연다(G14). {id}가 BFF의 구체 경로(/sessions/current)에 걸리면 열지 않는다(G13).
  const routes: Record<string, Method[]> = {};
  for (const [path, method, actions] of [
    [collection, "GET", ["list", "export"]],
    [item, "GET", ["show"]],
    [collection, "POST", ["create"]],
    [item, "PATCH", ["edit"]],
    [item, "DELETE", ["delete"]],
  ] as const) {
    if (!operation(path, method) || !actions.some((action) => access[action])) continue;
    const shadowed = bffOwned.find((owned) => {
      const [ownedMethod, ownedPath = ""] = owned.split(" ");
      return (
        path === item &&
        (ownedMethod === "*" || ownedMethod === method) &&
        ownedPath.startsWith(`${collection}/`) &&
        ownedPath.split("/").length === 3
      );
    });
    if (shadowed)
      review.push(
        `${actions[0]}: ${method} /api/v1${path}는 BFF가 맡는 ${shadowed}에도 걸려 열지 않는다. src/bff/routes.ts의 bffOwnedRoutes가 막는지 확인하고 연다.`,
      );
    else (routes[path] ??= []).push(method);
  }
  return {
    sort: list["x-jsonapi-sort"] ?? [],
    filters,
    relationships,
    writable: created.filter((key) => updated.includes(key)),
    createOnly: created.filter((key) => !updated.includes(key)),
    updateOnly: updated.filter((key) => !created.includes(key)),
    access,
    routes,
    review,
  };
}
export type ContractDeclaration = ReturnType<typeof declarationFromContract>;
