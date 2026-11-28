import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { pnpm } from "./process.mjs";

const root = resolve(import.meta.dirname, "..");
let temporary: string;
let project: string;
let copiedTools: typeof import("./process.mjs");
function run(name: string, ...args: string[]) {
  return copiedTools.pnpm(["gen:resource", name, ...args], { cwd: project });
}
function file(path: string) {
  return readFileSync(join(project, path), "utf8");
}
const registrations = [
  "messages/ko.json",
  "messages/en.json",
  "src/resources/index.ts",
  "src/bff/routes.ts",
];
const snapshot = () => registrations.map(file);

async function copyProject() {
  mkdirSync(join(root, ".cache"), { recursive: true });
  temporary = mkdtempSync(join(root, ".cache/gen-resource-"));
  project = join(temporary, "project");
  mkdirSync(project);
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (
      ["src", "scripts", "messages", "docs", "contract", "e2e", ".claude"].includes(entry.name) ||
      (!entry.isDirectory() &&
        /^(package\.json|.*config\.(ts|mjs|json)|tsconfig.*\.json|next-env\.d\.ts|\.prettierignore)$/.test(
          entry.name,
        )) ||
      [".prettierrc.json", ".gitignore", "pnpm-lock.yaml", "pnpm-workspace.yaml"].includes(
        entry.name,
      )
    ) {
      // 환경 파일(.env*)은 읽지도 복사하지도 않는다.
      cpSync(join(root, entry.name), join(project, entry.name), {
        recursive: true,
        filter: (path) =>
          !/(^|[/\\])(node_modules|\.cache|\.next|\.env[^/\\]*)([/\\]|$)/.test(
            relative(root, path),
          ),
      });
    }
  }
  const installed = pnpm(["install", "--offline", "--frozen-lockfile", "--ignore-scripts"], {
    cwd: project,
  });
  expect(installed.status, installed.stdout + installed.stderr).toBe(0);
  copiedTools = await import(pathToFileURL(join(project, "scripts/process.mjs")).href);
  // 이 사본의 CLI가 실행됐는지 결과로 확인한다.
  writeFileSync(
    join(project, "scripts/gen-resource.ts"),
    'console.info("copied-generator-entry");\n' + file("scripts/gen-resource.ts"),
  );
}
beforeAll(copyProject, 180000);
afterAll(() => {
  // 이 테스트가 만든 작업 트리 안의 임시 폴더만 지운다.
  if (temporary?.startsWith(join(root, ".cache/gen-resource-")))
    rmSync(temporary, { recursive: true, force: true });
}, 120000);

describe("계약 기반 리소스 생성", () => {
  it("계약에 없는 이름은 아무것도 쓰지 않고 거절한다", () => {
    expect(JSON.parse(file("package.json")).scripts["gen:resource"]).toBe(
      "tsx scripts/gen-resource.ts",
    );
    const before = snapshot();
    const result = run("comments");
    expect(result.status, result.stdout + result.stderr).toBe(1);
    expect(result.stdout).toContain("copied-generator-entry");
    expect(result.stderr).toContain("GET /api/v1/comments");
    expect(snapshot()).toEqual(before);
    expect(existsSync(join(project, "src/resources/comments"))).toBe(false);
    for (const name of ["Posts", "a_bs", "admins", ""]) expect(run(name).status).toBe(1);
    expect(snapshot()).toEqual(before);
  });

  it("이미 있는 리소스는 거절한다", () => {
    const before = snapshot();
    const posts = run("posts");
    expect(posts.status).toBe(1);
    expect(posts.stderr).toContain("이미 있다");
    // 화면 폴더가 없어도 선언·프록시 등록이 남아 있으면 거절한다.
    const permissions = join(project, "src/resources/permissions");
    renameSync(permissions, `${permissions}-moved`);
    try {
      const registered = run("permissions");
      expect(registered.status).toBe(1);
      expect(registered.stderr).toContain("이미 있다");
    } finally {
      renameSync(`${permissions}-moved`, permissions);
    }
    // 메시지만 있어도 거절하고 화면을 만들지 않는다.
    const catalog = JSON.parse(before[0]!);
    catalog.resources.sessions = { name: "이미 등록" };
    try {
      writeFileSync(join(project, "messages/ko.json"), JSON.stringify(catalog, null, 2) + "\n");
      const message = run("sessions", "--singular", "session");
      expect(message.status).toBe(1);
      expect(message.stderr).toContain("resources.sessions");
      expect(existsSync(join(project, "src/resources/sessions"))).toBe(false);
    } finally {
      writeFileSync(join(project, "messages/ko.json"), before[0]!);
    }
    expect(snapshot()).toEqual(before);
  });

  it("sessions를 만들면 선언·화면·등록·문구가 생기고 사본의 tsc·eslint·vitest src/resources가 통과한다", async () => {
    const result = run("sessions", "--singular", "session");
    expect(result.status, result.stdout + result.stderr).toBe(0);
    expect(result.stdout).toContain("고칠 곳");
    expect(result.stdout).toContain("src/resources/sessions/resource.ts");

    const declaration = file("src/resources/sessions/resource.ts");
    expect(declaration).toContain("export const sessionsDeclaration = defineResource({");
    expect(declaration).toContain('name: "sessions"');
    expect(declaration).toContain('sort: ["createdAt", "lastUsedAt"]');
    expect(declaration).toContain('relationships: { user: { type: "users" } }');
    expect(declaration).toContain("writable: []");
    expect(declaration).not.toMatch(/\b(create|edit|delete): \[/);
    expect(declaration).toContain("gen:resource: 고칠 곳 — delete: x-permission이 없다");
    for (const screen of ["SessionList", "SessionShow", "SessionEdit", "SessionCreate"])
      expect(file(`src/resources/sessions/${screen}.tsx`)).toContain(`export function ${screen}`);
    expect(file("src/resources/sessions/index.tsx")).toContain('name: "sessions"');
    expect(file("src/resources/sessions/choices.ts")).toContain("resources.sessions.status.draft");
    expect(existsSync(join(project, "src/resources/sessions/SessionEdit.test.tsx"))).toBe(false);

    const index = file("src/resources/index.ts");
    expect(index).toContain('import { sessions, sessionsDeclaration } from "./sessions";');
    expect(index).toMatch(/declarations: ResourceDeclaration\[\] = \[[^\]]*sessionsDeclaration/);
    expect(index).toMatch(/resources: ResourceProps\[\] = \[[^\]]*\bsessions\b/);
    // BFF가 맡는 POST /sessions(로그인)는 브라우저 프록시에 열지 않는다(G13).
    const routes = file("src/bff/routes.ts");
    expect(routes).toContain('"/sessions": ["GET"],');
    expect(routes).not.toContain('"/sessions/{id}"');
    const { matchProxyRoute } = await import(
      pathToFileURL(join(project, "src/bff/routes.ts")).href
    );
    expect(matchProxyRoute(["sessions"], "GET")).toEqual({ ok: true, path: "/sessions" });
    for (const [segments, method] of [
      [["sessions"], "POST"],
      [["sessions", "current"], "DELETE"],
    ] as const)
      expect(matchProxyRoute(segments, method)).toEqual({ ok: false, status: 404 });
    for (const locale of ["ko", "en"]) {
      const catalog = JSON.parse(file(`messages/${locale}.json`));
      expect(catalog.resources.sessions.name).toEqual(expect.any(String));
      expect(catalog.resources.sessions.fields.lastUsedAt).toBe("lastUsedAt");
      expect(catalog.resources.posts.name).toEqual(expect.any(String));
    }

    for (const [command, args] of [
      ["next", ["typegen"]],
      ["tsc", ["--noEmit", "--project", "tsconfig.check.json"]],
      ["eslint", ["src/resources", "src/bff/routes.ts"]],
      ["vitest", ["run", "src/resources"]],
    ] as const) {
      const step = copiedTools.binary(command, [...args], { cwd: project });
      expect(step.status, `${command}:\n${step.stdout}\n${step.stderr}`).toBe(0);
      console.info(`생성 사본 ${command}: 성공`);
      if (command === "vitest")
        console.info(step.stdout.match(/Test Files[^\n]*\n\s*Tests[^\n]*/)?.[0]);
    }
  }, 300000);
});
