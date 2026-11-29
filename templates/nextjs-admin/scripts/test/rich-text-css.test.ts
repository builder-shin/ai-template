import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const app = join(import.meta.dirname, "../../src/app");
const css = readFileSync(join(app, "rich-text.css"), "utf8");
const rules = css.replace(/\/\*[\s\S]*?\*\//g, "");
const forbidden = /#[0-9a-f]{3,8}\b|\d+px/i;

it("rich-text.css는 토큰만 쓰고 hex·px가 없다", () => {
  expect(css).not.toMatch(forbidden);
  // 대조: 본문·편집기 서식은 토큰으로 쓴다.
  expect(rules).toContain("var(--");
  // 대조: 정규식은 hex·px를 찾는다.
  expect("a { color: #fff }").toMatch(forbidden);
  expect("a { width: 4px }").toMatch(forbidden);
});

it("admin.css는 토큰·em만 쓰고 globals.css가 가져온다", () => {
  expect(readFileSync(join(app, "admin.css"), "utf8")).not.toMatch(forbidden);
  expect(readFileSync(join(app, "globals.css"), "utf8")).toContain('@import "./admin.css";');
});

it("rich-text.css는 section.ra-rich-text를 가두고 globals.css가 가져온다", () => {
  const rule = /section\.ra-rich-text\s*\{([^}]*)\}/.exec(rules);
  const declarations = (rule?.[1] ?? "").replace(/\s+/g, " ");
  for (const declaration of [
    "contain: paint;",
    "overflow: clip;",
    "isolation: isolate;",
    "position: relative;",
  ])
    expect(declarations).toContain(declaration);
  expect(readFileSync(join(app, "globals.css"), "utf8")).toContain('@import "./rich-text.css";');
});
