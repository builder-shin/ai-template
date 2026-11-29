import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { mkdirSync, mkdtempSync, writeFileSync, realpathSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { appArchitectureConfig } from "./app.mjs";
import { designConfig, paletteFile, richTextFile, tabPanelFile } from "./design.mjs";

let root: string;
beforeAll(() => {
  root = realpathSync.native(mkdtempSync(join(tmpdir(), "aitpl-admin-lint-")));
  writeFileSync(
    join(root, "tsconfig.json"),
    JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] }, jsx: "preserve" } }),
  );
  for (const folder of [
    "admin",
    "providers",
    "app",
    "bff",
    "resources/posts",
    "resources/users",
    "lib/session",
    "lib/api",
  ])
    mkdirSync(join(root, "src", folder), { recursive: true });
  for (const file of [
    "admin/index.ts",
    "providers/p.ts",
    "resources/index.ts",
    "resources/posts/b.ts",
    "resources/users/b.ts",
    "lib/session/cookie.ts",
    "lib/api/client.ts",
    "lib/api/schema.d.ts",
    "bff/x.ts",
    "resources/internal.ts",
    "app/globals.css",
    "app/globals.ts",
    "admin/x.css",
    "astryx-themes.ts",
  ])
    writeFileSync(join(root, "src", file), "export const x = 1;");
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

async function lint(path: string, code: string) {
  const eslint = new ESLint({
    cwd: root,
    overrideConfigFile: true,
    overrideConfig: [
      { files: ["**/*.{ts,tsx}"], languageOptions: { parser: tseslint.parser } },
      appArchitectureConfig(root),
      ...designConfig(),
    ],
  });
  return (await eslint.lintText(code, { filePath: join(root, path) })).flatMap((file) =>
    file.messages.map((message) => message.ruleId),
  );
}

describe("디자인 안티목표", () => {
  it.each([
    "export const a = <div />;",
    "export const a = <span />;",
    "export const a = <section />;",
    'export const a = createElement("div");',
    'export const a = React.createElement("span", null);',
    'export const a = (d: Document) => d.createElement("section");',
    "export const a = <A style={{}} />;",
    'export const a = "#fff";',
    'export const a = "12px";',
    "export const a = `#fff`;",
    "export const a = `12px`;",
    'import "./x.css";',
  ])("화면 코드의 위반을 정확히 한 번 막는다: %s", async (code) => {
    expect(await lint("src/admin/x.tsx", code)).toHaveLength(1);
  });

  it("E2E 고정 화면에도 같은 규칙을 쓴다", async () => {
    for (const path of [
      "src/app/e2e-fixtures/fixture-app.tsx",
      "src/app/e2e-fixtures/[[...rest]]/page.fixture.tsx",
    ])
      expect(await lint(path, "export const a = <div />;"), path).toEqual(["no-restricted-syntax"]);
  });

  const htmlBypasses = [
    "export const a = <p dangerouslySetInnerHTML={{ __html: h }} />;",
    'export const a = <section className="ra-rich-text" dangerouslySetInnerHTML={{ __html: h }} />;',
    'export const a = <section className={c ? "ra-rich-text" : "x"} dangerouslySetInnerHTML={{ __html: h }} />;',
    "export const a = <p {...{ dangerouslySetInnerHTML: { __html: h } }} />;",
    "const x = { dangerouslySetInnerHTML: { __html: h } }; export const a = <p {...x} />;",
    'const x = { "dangerouslySetInnerHTML": { __html: h } }; export const a = <p {...x} />;',
    'export const a = createElement("p", { dangerouslySetInnerHTML: { __html: h } });',
    "export const a = (p: any) => { p.dangerouslySetInnerHTML = { __html: h }; };",
    'export const a = (p: any) => { p["dangerouslySetInnerHTML"] = { __html: h }; };',
    "export const a = (e: Element) => { e.innerHTML = h; };",
    "export const a = (e: Element) => { e.outerHTML = h; };",
    'export const a = (e: Element) => e.insertAdjacentHTML("beforeend", h);',
    "export const a = (d: Document) => d.write(h);",
    "export const a = (r: Range) => r.createContextualFragment(h);",
  ];

  it.each(htmlBypasses)("HTML 주입은 RichTextField.tsx 밖에서 막는다: %s", async (code) => {
    // section을 쓴 예는 section 규칙에도 걸리므로, section을 허용하는 TabPanel에서 HTML 규칙만 따로 본다.
    expect(await lint(tabPanelFile, code)).toEqual(["no-restricted-syntax"]);
    // section 예는 section 규칙에도 한 번 더 걸린다.
    const expected = Array<string>(code.includes("<section") ? 2 : 1).fill("no-restricted-syntax");
    expect(await lint("src/admin/field/Other.tsx", code)).toEqual(expected);
    expect(await lint("src/resources/posts/x.tsx", code)).toEqual(expected);
  });

  it("RichTextField.tsx만 HTML 주입을 허용하고 나머지 디자인 규칙은 그대로다", async () => {
    for (const code of htmlBypasses) expect(await lint(richTextFile, code), code).toEqual([]);
    expect(await lint(richTextFile, "export const a = <div />;")).toEqual(["no-restricted-syntax"]);
    expect(await lint(richTextFile, 'import "../x.css";')).toEqual(["no-restricted-imports"]);
  });

  it("hex 색은 리치 텍스트 팔레트 파일만 허용하고 나머지 디자인 규칙은 그대로다", async () => {
    for (const code of ['export const a = "#b71c1c";', "export const a = `#fff`;"]) {
      expect(await lint(paletteFile, code), code).toEqual([]);
      expect(await lint("src/admin/input/rich-text/Other.ts", code), code).toEqual([
        "no-restricted-syntax",
      ]);
    }
    // palette.ts는 JSX가 없는 .ts라 px와 HTML 주입으로 나머지 규칙을 본다.
    for (const code of [
      'export const a = "12px";',
      "export const a = (e: Element) => { e.innerHTML = h; };",
    ])
      expect(await lint(paletteFile, code), code).toEqual(["no-restricted-syntax"]);
  });

  it("원시 section은 RichTextField.tsx와 TabPanel.tsx만 허용한다", async () => {
    const code = "export const a = <section hidden />;";
    expect(await lint(richTextFile, code)).toEqual([]);
    expect(await lint(tabPanelFile, code)).toEqual([]);
    expect(await lint(tabPanelFile, "export const a = <div />;")).toEqual(["no-restricted-syntax"]);
    expect(await lint("src/admin/input/Other.tsx", code)).toEqual(["no-restricted-syntax"]);
    expect(await lint("src/resources/posts/x.tsx", code)).toEqual(["no-restricted-syntax"]);
  });

  it("리소스 화면도 막는다", async () => {
    expect(await lint("src/resources/posts/x.tsx", "export const a = <span />;")).toHaveLength(1);
  });

  it("테스트 파일과 app 껍데기는 디자인 규칙 밖이다", async () => {
    expect(await lint("src/admin/x.test.tsx", "export const a = <div />;")).toEqual([]);
    expect(await lint("src/app/globals.tsx", 'import "./globals.css";')).toEqual([]);
  });
});

describe("계층 방향", () => {
  it.each([
    ["src/admin/a.tsx", 'import { x } from "@/providers/p";'],
    ["src/providers/p.ts", 'import { x } from "@/admin";'],
    ["src/resources/posts/a.tsx", 'import { x } from "@/resources/users/b";'],
    ["src/resources/posts/a.tsx", 'import { x } from "@/lib/session/cookie";'],
    ["src/providers/p2.ts", 'import { x } from "@/lib/api/client";'],
    ["src/app/page.ts", 'import { x } from "@/resources/internal";'],
    ["src/app/page.ts", 'import { x } from "@/resources/posts/b";'],
    ["src/admin/a.tsx", 'import { x } from "@/lib/api/schema";'],
    ["src/admin/a.tsx", 'import { x } from "@/bff/x";'],
    ["src/resources/posts/a.tsx", 'import { x } from "@/app/globals";'],
    ["src/resources/posts/a.tsx", 'import { x } from "@/bff/x";'],
    ["src/providers/p2.ts", 'import { x } from "@/resources/posts/b";'],
    ["src/admin/a.tsx", 'import { themes } from "@/astryx-themes";'],
  ])("어기면 막는다: %s", async (path, code) => {
    expect(await lint(path, code)).toContain("boundaries/dependencies");
  });

  it.each([
    ["src/resources/posts/a.tsx", 'import { x } from "@/admin";'],
    ["src/resources/posts/a.tsx", 'import { x } from "./b";'],
    ["src/providers/p2.ts", 'import type { x } from "@/lib/api/schema";'],
    ["src/app/page.ts", 'import { x } from "@/resources";'],
    ["src/app/page.ts", 'import { themes } from "@/astryx-themes";'],
  ])("허용한다: %s", async (path, code) => {
    expect(await lint(path, code)).toEqual([]);
  });

  it("bff 라우트에 server-only를 요구한다", async () => {
    expect(await lint("src/app/bff/a/route.ts", "export const x = 1;")).toContain(
      "template/server-only",
    );
  });
});
