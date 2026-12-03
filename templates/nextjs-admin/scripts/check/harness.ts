import ts from "typescript";
import { envKeys } from "../envfile.mjs";
import { isGenerated } from "./files";
import { loadingCopyProblems } from "./loading-copy";
import { parseAppConfig } from "../../src/lib/app-config.mjs";
import { parseGenConfig } from "../gen-config.mjs";

const lineCount = (text: string) => (text ? text.replace(/\n$/, "").split("\n").length : 0);

function suppressionProblems(path: string, source: string): string[] {
  const problems: string[] = [];
  const lines = source.split(/\r?\n/);
  const file = ts.createSourceFile(
    path,
    source,
    ts.ScriptTarget.Latest,
    true,
    path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const checked = new Set<number>();
  function check(position: number, comments: readonly { pos: number; end: number }[]) {
    const line = file.getLineAndCharacterOfPosition(position).line;
    if (checked.has(line)) return;
    const start = file.getPositionOfLineAndCharacter(line, 0);
    const end = start + (lines[line]?.length ?? 0);
    if (
      !comments.some((comment) =>
        /(?:사유:|--|reason:)\s*\S.{3,}/.test(
          source.slice(Math.max(start, comment.pos), Math.min(end, comment.end)),
        ),
      )
    ) {
      checked.add(line);
      problems.push(`${path}:${line + 1} 억제 — 같은 줄에 사유: 설명을 적는다.`);
    }
  }
  const ranges = new Map<number, { pos: number; end: number }>();
  function collectComments(node: ts.Node) {
    const children = node.getChildren(file);
    if (children.length) {
      children.forEach(collectComments);
    } else if (node.kind !== ts.SyntaxKind.JsxText) {
      // 파서가 구분한 토큰 앞의 trivia만 읽어 템플릿·JSX 본문을 제외한다.
      const start = node.getStart(file);
      const collect = (pos: number, end: number) => {
        if (end <= start) ranges.set(pos, { pos, end });
      };
      ts.forEachLeadingCommentRange(source, node.pos, collect);
      ts.forEachTrailingCommentRange(source, node.pos, collect);
    }
  }
  collectComments(file);
  const comments = [...ranges.values()];
  for (const comment of comments)
    for (const match of source
      .slice(comment.pos, comment.end)
      .matchAll(/eslint-disable\b|@ts-(?:expect-error|ignore|nocheck)\b/g))
      check(comment.pos + match.index, [comment]);
  function visit(node: ts.Node) {
    if (node.kind === ts.SyntaxKind.AnyKeyword) {
      const position = node.getStart(file);
      check(
        position,
        comments.filter((comment) => comment.pos > position),
      );
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return problems;
}

export function checkHarness(
  files: Record<string, string>,
  schemaKeys: readonly string[],
): string[] {
  const problems: string[] = [];
  const appConfigSource = files["app.config.json"];
  if (appConfigSource !== undefined) {
    try {
      const config = parseAppConfig(JSON.parse(appConfigSource));
      const pkg = JSON.parse(files["package.json"] ?? "{}");
      if (pkg.scripts?.start !== `next start --port ${config.ports.dev}`)
        problems.push(
          `package.json:1 start — app.config.json의 dev 포트로 고친다: next start --port ${config.ports.dev}`,
        );
      const appUrl = files[".env.example"]?.match(/^\s*APP_URL\s*=(.*)$/m)?.[1];
      const genConfig = parseGenConfig(files["gen.config.json"] ?? "{}");
      for (const [key, suffix] of [
        ["API_BASE_URL", "/api/v1"],
        ["NEXT_PUBLIC_REALTIME_URL", ""],
      ] as const) {
        const value = files[".env.example"]?.match(new RegExp(`^\\s*${key}\\s*=(.*)$`, "m"))?.[1];
        // 백엔드 스펙을 선택한 조합·단독 프로젝트에는 목 주소를 강제하지 않는다.
        if (value === undefined || genConfig.openapi !== undefined) continue;
        const expected = `http://localhost:${config.ports.mock}${suffix}`;
        let matches = false;
        try {
          const url = new URL(value.split(" #")[0]?.trim() ?? "");
          // isStandalone과 같은 loopback 주소만 목 포트 드리프트 검사 대상이다.
          if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) continue;
          matches =
            url.protocol === "http:" &&
            url.port === String(config.ports.mock) &&
            (suffix ? /^\/api\/v1\/?$/.test(url.pathname) : url.pathname === "/");
        } catch {
          /* URL이 아니어도 같은 수정 안내를 낸다. */
        }
        if (!matches)
          problems.push(
            `.env.example:1 환경 — ${key}: app.config.json의 mock 포트로 고친다: ${expected}`,
          );
      }
      if (appUrl !== undefined) {
        const expectedOrigin = `http://localhost:${config.ports.dev}`;
        let origin = "";
        try {
          origin = new URL(appUrl.split(" #")[0]?.trim() ?? "").origin;
        } catch {
          /* URL이 아니어도 같은 수정 안내를 낸다. */
        }
        if (origin !== expectedOrigin)
          problems.push(
            `.env.example:1 환경 — APP_URL을 app.config.json의 dev 포트로 고친다: ${expectedOrigin}`,
          );
      }
    } catch (error) {
      problems.push(error instanceof Error ? error.message : String(error));
    }
  }
  if (!("AGENTS.md" in files)) problems.push("AGENTS.md:1 지침 — 루트 지침을 만든다.");
  for (const [path, content] of Object.entries(files)) {
    problems.push(...loadingCopyProblems(path, content));
    if (/(^|\/)AGENTS.md$/.test(path)) {
      const paired = path.replace(/AGENTS.md$/, "CLAUDE.md");
      if (!(paired in files)) problems.push(`${paired}:1 지침 — @AGENTS.md 한 줄을 적는다.`);
    }
    if (/(^|\/)CLAUDE.md$/.test(path)) {
      if (!(path.replace(/CLAUDE.md$/, "AGENTS.md") in files))
        problems.push(`${path}:1 지침 — AGENTS.md 원본을 만든다.`);
      if (content.trim() !== "@AGENTS.md")
        problems.push(`${path}:1 지침 — @AGENTS.md 한 줄만 적는다.`);
    }
    if (path === "AGENTS.md" && lineCount(content) > 200)
      problems.push(`${path}:201 크기 — 200줄 이하로 나눈다.`);
    if (isGenerated(path)) {
      // 동기화한 계약은 원본 헤더를 보존하고 각 패키지에서 최신 여부를 검사한다.
      if (path.startsWith("contract/")) continue;
      if (!/직접 수정 금지|do not edit/i.test(content.split("\n")[0] ?? "")) {
        problems.push(`${path}:1 생성물 — 생성기에 직접 수정 금지 헤더를 더한다.`);
      }
      continue;
    }
    // Astryx 테마 편집기·theme add가 만드는 생성물은 크기와 억제를 검사하지 않는다.
    // 편집기가 한 번만 쓰고 사람이 고치는 themes/<이름>/<이름>.theme.ts는 검사한다.
    if (/^(?:src\/)?themes\//.test(path) && !/^themes\/[^/]+\/[^/]+\.theme\.ts$/.test(path))
      continue;
    if (!/\.(?:[cm]?[jt]sx?)$/.test(path) || path === "next-env.d.ts") continue;
    const limit = /(?:\.test\.[^/]+$|^e2e\/|\/fixtures\/)/.test(path) ? 600 : 400;
    if (lineCount(content) > limit)
      problems.push(`${path}:${limit + 1} 크기 — ${limit}줄 이하로 나눈다.`);
    problems.push(...suppressionProblems(path, content));
  }
  const exampleKeys = new Set<string>(envKeys(files[".env.example"] ?? ""));
  const schema = new Set(schemaKeys);
  for (const key of schema)
    if (!exampleKeys.has(key)) problems.push(`.env.example:1 환경 — ${key}를 더한다.`);
  for (const key of exampleKeys)
    if (!schema.has(key)) problems.push(`.env.example:1 환경 — ${key}를 지우거나 스키마에 더한다.`);
  return problems;
}
