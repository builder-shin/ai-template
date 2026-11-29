import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { isUtf8 } from "node:buffer";
import ts from "typescript";
import { parse } from "yaml";
import { format, resolveConfig } from "prettier";
import { resolveContractPaths } from "../gen-config.mjs";
import { declarationFromContract, type ContractDeclaration, type OpenApi } from "./contract";
import { GenerateError, namesFor, rename, type Names } from "../generator/names";
import { directive, transform } from "../generator/transform";
import { style } from "./style";

function rejectLinks(root: string, path: string) {
  let input = root;
  for (const part of path.split("/")) {
    input = join(input, part);
    if (lstatSync(input).isSymbolicLink())
      throw new GenerateError(`${path}: 입력 경로에 링크를 두지 않는다.`);
  }
}
function files(root: string, directory: string): string[] {
  rejectLinks(root, directory);
  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap((entry) => {
    const path = `${directory}/${entry.name}`;
    if (entry.isSymbolicLink())
      throw new GenerateError(`${path}: 골든 리소스에 링크를 두지 않는다.`);
    return entry.isDirectory() ? files(root, path) : [path];
  });
}
function read(root: string, path: string) {
  rejectLinks(root, path);
  const bytes = readFileSync(join(root, path));
  if (
    !isUtf8(bytes) ||
    bytes.some((byte) => (byte < 32 && byte !== 9 && byte !== 10 && byte !== 13) || byte === 127)
  )
    throw new GenerateError(`${path}: 바이너리 대신 올바른 UTF-8 텍스트를 둔다.`);
  return bytes.toString("utf8");
}
type Catalog = { [key: string]: string | Catalog };
function catalogCopy(catalog: Catalog, names: Names): Catalog {
  return Object.fromEntries(
    Object.entries(catalog).map(([key, value]) => [
      rename(key, names, style, "identifier"),
      typeof value === "string" ? rename(value, names, style) : catalogCopy(value, names),
    ]),
  );
}

const declared = [
  "sort",
  "filters",
  "relationships",
  "writable",
  "createOnly",
  "updateOnly",
  "access",
] as const;

/** 골든 선언의 defineResource 값을 계약 값으로 바꾼다. 표시 주석과 name은 남긴다(D16). */
function declarationSource(source: string, declaration: ContractDeclaration) {
  const tree = ts.createSourceFile("resource.ts", source, ts.ScriptTarget.Latest, true);
  let object: ts.ObjectLiteralExpression | undefined;
  (function find(node: ts.Node) {
    if (
      ts.isCallExpression(node) &&
      node.expression.getText(tree) === "defineResource" &&
      node.arguments[0] &&
      ts.isObjectLiteralExpression(node.arguments[0])
    )
      object = node.arguments[0];
    else ts.forEachChild(node, find);
  })(tree);
  if (!object)
    throw new GenerateError("골든 resource.ts: defineResource({ ... }) 선언을 복원한다.");
  const values: Record<string, unknown> = {
    ...declaration,
    relationships: Object.keys(declaration.relationships).length
      ? declaration.relationships
      : undefined,
    createOnly: declaration.createOnly.length ? declaration.createOnly : undefined,
    updateOnly: declaration.updateOnly.length ? declaration.updateOnly : undefined,
  };
  const edits: { start: number; end: number; value: string }[] = [];
  const seen = new Set<string>();
  let afterWritable = object.properties.end;
  for (const property of object.properties) {
    const key = property.name?.getText(tree) ?? "";
    if (!ts.isPropertyAssignment(property) || !(declared as readonly string[]).includes(key))
      continue;
    seen.add(key);
    const end = property.end + (source[property.end] === "," ? 1 : 0);
    if (key === "writable") afterWritable = end;
    const value = values[key];
    if (value === undefined) {
      edits.push({ start: property.getFullStart(), end, value: "" });
      continue;
    }
    const comments =
      key === "access"
        ? declaration.review.map((item) => `// gen:resource: 고칠 곳 — ${item}\n`).join("")
        : "";
    const start = property.getStart(tree);
    edits.push({ start, end: start, value: comments });
    edits.push({
      start: property.initializer.getStart(tree),
      end: property.initializer.end,
      value: JSON.stringify(value),
    });
  }
  const missing = declared
    .filter((key) => !seen.has(key) && values[key] !== undefined)
    .map((key) => `\n${key}: ${JSON.stringify(values[key])},`)
    .join("");
  if (missing) edits.push({ start: afterWritable, end: afterWritable, value: missing });
  let result = source;
  for (const edit of edits.sort((a, b) => b.start - a.start))
    result = result.slice(0, edit.start) + edit.value + result.slice(edit.end);
  return result;
}

const append = (list: string, item: string) =>
  list.trim() ? `${list.trimEnd().replace(/,$/, "")}, ${item}` : item;

export async function generateResource(root: string, name: string, singular?: string) {
  const names = namesFor(name, style, singular);
  const openapi = resolveContractPaths(root).openapi;
  const contractPath = relative(root, openapi).replaceAll("\\", "/");
  const declaration = declarationFromContract(parse(read(root, contractPath)) as OpenApi, name);
  const target = `src/resources/${name}`;
  if (existsSync(join(root, target)))
    throw new GenerateError(`이미 있다: ${target}. 다른 이름을 쓴다.`);

  const writes = new Map<string, string>();
  const indexFile = "src/resources/index.ts";
  let index = read(root, indexFile);
  if (index.includes(`${names.camel}Declaration`) || index.includes(`from "./${name}"`))
    throw new GenerateError(`${indexFile}: ${name} 선언이 declarations에 이미 있다.`);
  const routesFile = "src/bff/routes.ts";
  const routes = read(root, routesFile);
  const block = /(export const proxyRoutes = \{\n)([\s\S]*?)(\n\} as const)/.exec(routes);
  if (!block) throw new GenerateError(`${routesFile}: proxyRoutes 목록을 복원한다.`);
  const lines = block[2]!.split("\n");
  for (const [route, methods] of Object.entries(declaration.routes)) {
    if (lines.some((line) => line.trim().startsWith(`"${route}":`)))
      throw new GenerateError(`${routesFile}: proxyRoutes에 이미 있다: ${route}`);
    const at = lines.findIndex((line) => (/^\s*"([^"]+)":/.exec(line)?.[1] ?? "") > route);
    lines.splice(at < 0 ? lines.length : at, 0, `  "${route}": ${JSON.stringify(methods)},`);
  }
  writes.set(
    routesFile,
    routes.slice(0, block.index) +
      block[1] +
      lines.join("\n") +
      routes.slice(block.index + block[1]!.length + block[2]!.length),
  );

  const golden = "src/resources/posts";
  for (const path of files(root, golden)) {
    // 골든 테스트는 posts 계약의 업로드 흐름을 확인한다. 새 리소스 테스트는 레시피대로 쓴다.
    if (/\.test\.tsx?$/.test(path)) continue;
    if (!/\.tsx?$/.test(path))
      throw new GenerateError(`${path}: 골든 리소스는 TS·TSX 텍스트만 둔다.`);
    const content = transform(read(root, path), names, style, path);
    writes.set(
      target + rename(path.slice(golden.length), names, style),
      path === `${golden}/resource.ts` ? declarationSource(content, declaration) : content,
    );
  }

  const imports = [...index.matchAll(/^import [^;]+;\n/gm)].at(-1);
  const lists = ["declarations", "resources"].map(
    (list) => new RegExp(`(export const ${list}\\b[^=]*=\\s*\\[)([^\\]]*)\\]`),
  );
  if (!imports || lists.some((list) => !list.test(index)))
    throw new GenerateError(`${indexFile}: import와 declarations·resources 목록을 복원한다.`);
  const at = imports.index + imports[0].length;
  index = `${index.slice(0, at)}import { ${names.camel}, ${names.camel}Declaration } from "./${name}";\n${index.slice(at)}`;
  index = index
    .replace(lists[0]!, (_, head, body) => `${head}${append(body, `${names.camel}Declaration`)}]`)
    .replace(lists[1]!, (_, head, body) => `${head}${append(body, names.camel)}]`);
  writes.set(indexFile, index);

  // 계약에서 만든 선언의 키는 resources.test가 라벨을 요구한다. 없는 라벨은 키 이름으로 채운다.
  const labelKeys = [
    ...declaration.writable,
    ...declaration.createOnly,
    ...declaration.updateOnly,
    ...declaration.sort,
    ...Object.keys(declaration.filters),
  ].filter((key) => key !== "q" && key !== "id");
  for (const locale of ["ko", "en"]) {
    const path = `messages/${locale}.json`;
    const catalog = JSON.parse(read(root, path)) as Catalog;
    const resources = catalog.resources;
    if (!resources || typeof resources === "string" || typeof resources.posts !== "object")
      throw new GenerateError(`${path}: resources.posts 번역을 복원한다.`);
    if (Object.hasOwn(resources, name))
      throw new GenerateError(`${path}: 이미 있다: resources.${name}. 다른 이름을 쓴다.`);
    const copy = catalogCopy(resources.posts, names);
    const fields = (typeof copy.fields === "object" ? copy.fields : (copy.fields = {})) as Catalog;
    for (const key of labelKeys) fields[key] ??= key;
    resources[name] = copy;
    writes.set(path, JSON.stringify(catalog, null, 2) + "\n");
  }

  // 모든 충돌·입력을 확인하고 포맷한 뒤에만 쓴다. 거절할 때는 아무것도 쓰지 않는다.
  const formatted = new Map<string, string>();
  const config = await resolveConfig(join(root, "package.json"));
  for (const [path, content] of writes)
    formatted.set(path, await format(content, { ...config, filepath: path }));
  for (const [path, content] of formatted) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  const review: string[] = [];
  for (const [path, content] of formatted) {
    if (!path.startsWith(target)) continue;
    content.split("\n").forEach((line, index) => {
      if (/^(고칠 곳|그대로)/.test(directive(line, style) ?? ""))
        review.push(`${path}:${index + 1} ${line.trim()}`);
    });
  }
  return { names, paths: [...formatted.keys()], review };
}
