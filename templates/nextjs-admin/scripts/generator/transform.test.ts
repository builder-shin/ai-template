import { expect, it } from "vitest";
import { namesFor, type GeneratorStyle } from "./names";
import { directive, transform } from "./transform";

const web: GeneratorStyle = {
  tag: "gen:feature",
  quoted: "camel",
  reserved: [],
  defaultFilename: "feature.tsx",
};
const admin: GeneratorStyle = { ...web, tag: "gen:resource", defaultFilename: "resource.tsx" };

it("표시 태그는 style.tag만 읽는다", () => {
  expect(directive("// gen:resource: 고칠 곳 — 확인 */", admin)).toBe("고칠 곳 — 확인");
  expect(directive("// gen:resource: 그대로", web)).toBeUndefined();
  const source = [
    "const keepPost = 1; // gen:feature: 빼기",
    "const dropPost = 2; // gen:resource: 빼기",
    'const resourceType = "posts"; // gen:resource: 그대로',
  ].join("\n");
  const names = namesFor("blog-posts", web);
  // web은 gen:resource 표시를 무시해 지우거나 보존하지 않고 이름을 바꾼다.
  expect(transform(source, names, web)).toBe(
    [
      "const dropBlogPost = 2; // gen:resource: 빼기",
      'const resourceType = "blogPosts"; // gen:resource: 그대로',
    ].join("\n"),
  );
  expect(transform(source, names, admin)).toBe(
    [
      "const keepBlogPost = 1; // gen:feature: 빼기",
      'const resourceType = "posts"; // gen:resource: 그대로',
    ].join("\n"),
  );
});
