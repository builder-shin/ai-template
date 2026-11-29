import { readFileSync } from "node:fs";
import { describe, expect, inject, it } from "vitest";
import { parse } from "yaml";
import { relationKey } from "@/providers/resource";
import en from "../../messages/en.json";
import ko from "../../messages/ko.json";
import { declarations } from "./index";

type Schema = {
  $ref?: string;
  properties?: Record<string, Schema>;
};
type Operation = {
  parameters?: { name: string }[];
  "x-jsonapi-sort"?: string[];
  requestBody?: { content: Record<string, { schema: Schema }> };
};
const contract = parse(readFileSync(inject("contractOpenapi"), "utf8")) as {
  paths: Record<string, Record<string, Operation>>;
  components: { schemas: Record<string, Schema> };
};

function resolve(schema: Schema | undefined): Schema {
  if (!schema?.$ref) return schema ?? {};
  return resolve(contract.components.schemas[schema.$ref.replace("#/components/schemas/", "")]);
}

/** requestBody 문서의 data.attributes·data.relationships 속성 이름 */
function writeKeys(operation: Operation | undefined) {
  const body = operation?.requestBody?.content["application/vnd.api+json"]?.schema;
  const data = resolve(resolve(body).properties?.data);
  return {
    attributes: Object.keys(resolve(data.properties?.attributes).properties ?? {}),
    relationships: Object.keys(resolve(data.properties?.relationships).properties ?? {}),
  };
}

function lookup(catalog: unknown, key: string): unknown {
  return key
    .split(".")
    .reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], catalog);
}

describe("리소스 선언", () => {
  it.each(declarations.map((d) => [d.name, d] as const))(
    "리소스 선언의 정렬·필터·쓰기 키는 계약에 있다: %s",
    (name, declaration) => {
      const list = contract.paths[`/api/v1/${name}`]?.get;
      expect(list, `GET /api/v1/${name}`).toBeDefined();
      expect(list!["x-jsonapi-sort"]).toEqual(expect.arrayContaining([...declaration.sort]));
      const parameters = list!.parameters?.map((parameter) => parameter.name) ?? [];
      for (const filter of Object.values(declaration.filters))
        expect(parameters).toContain(`filter[${filter}]`);

      const relations = Object.entries(declaration.relationships ?? {}).map(
        ([relation, { many }]) => [relationKey(relation, many === true), relation] as const,
      );
      // D9: POST는 writable+createOnly, PATCH는 writable+updateOnly를 받는다.
      for (const [operation, keys] of [
        [
          contract.paths[`/api/v1/${name}`]?.post,
          [...declaration.writable, ...(declaration.createOnly ?? [])],
        ],
        [
          contract.paths[`/api/v1/${name}/{id}`]?.patch,
          [...declaration.writable, ...(declaration.updateOnly ?? [])],
        ],
      ] as const) {
        if (keys.length === 0) continue;
        const { attributes, relationships } = writeKeys(operation);
        for (const key of keys) {
          const relation = relations.find(([recordKey]) => recordKey === key)?.[1];
          if (relation) expect(relationships, key).toContain(relation);
          else expect(attributes, key).toContain(key);
        }
      }
    },
  );

  it("리소스 이름과 선언한 필드의 라벨이 ko·en에 모두 있다", () => {
    for (const declaration of declarations) {
      const keys = new Set(
        [
          ...declaration.writable,
          ...(declaration.createOnly ?? []),
          ...(declaration.updateOnly ?? []),
          ...declaration.sort,
          ...Object.keys(declaration.filters),
        ].filter((key) => key !== "q" && key !== "id"),
      );
      for (const catalog of [ko, en]) {
        expect(lookup(catalog, `resources.${declaration.name}.name`)).toEqual(expect.any(String));
        for (const key of keys)
          expect(
            lookup(catalog, `resources.${declaration.name}.fields.${key}`),
            `${declaration.name}.${key}`,
          ).toEqual(expect.any(String));
      }
    }
  });
});
