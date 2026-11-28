import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { afterEach, expect, it } from "vitest";
import { readSharedAssets } from "../../src/verify-templates/manifest.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const appFiles = [
  "app.config.json",
  "e2e/targets/app.ts",
  "messages/en.json",
  "messages/ko.json",
  "scripts/check/steps.ts",
  "scripts/skills/sources.json",
  "scripts/test/e2e-app.ts",
  "src/lib/env.ts",
  "src/lib/session/routes.ts",
  // 공유 갱신 회귀가 앱 소유 proxy의 요청 헤더 문맥을 검사한다.
  "src/proxy.ts",
];

const fixtures: string[] = [];
afterEach(() => {
  for (const fixture of fixtures.splice(0)) rmSync(fixture, { recursive: true, force: true });
});

function fixture(files: Record<string, string>): { source: string; template: string } {
  const repo = mkdtempSync(join(tmpdir(), "aitpl-shared-imports-"));
  fixtures.push(repo);
  for (const [path, content] of Object.entries(files)) {
    const file = join(repo, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  return {
    source: resolve(repo, "shared/nextjs"),
    template: resolve(repo, "templates/nextjs"),
  };
}

function sourceFiles(path: string): string[] {
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    const file = join(path, entry.name);
    if (entry.isDirectory()) return sourceFiles(file);
    return /\.(?:ts|tsx|mjs)$/.test(entry.name) ? [file] : [];
  });
}

function resolveFile(path: string): string | undefined {
  return ["", ".ts", ".tsx", ".mjs", ".d.ts", "/index.ts"]
    .map((suffix) => path + suffix)
    .find((candidate) => existsSync(candidate) && statSync(candidate).isFile());
}

function sharedImports(source: string, template: string): { app: string[]; sourceOnly: string[] } {
  const sourceRoot = resolve(source);
  const templateRoot = resolve(template);
  const imports = new Set<string>();
  const sourceOnly = new Set<string>();
  for (const file of sourceFiles(sourceRoot)) {
    for (const { fileName } of ts.preProcessFile(readFileSync(file, "utf8"), true, true)
      .importedFiles) {
      let templatePath: string;
      if (fileName.startsWith("@/")) templatePath = join(templateRoot, "src", fileName.slice(2));
      else if (fileName.startsWith("./") || fileName.startsWith("../"))
        templatePath = join(templateRoot, relative(sourceRoot, dirname(file)), fileName);
      else continue;
      const resolved = resolveFile(templatePath);
      const path = relative(templateRoot, resolved ?? templatePath).replaceAll("\\", "/");
      const sourcePath = join(sourceRoot, path);
      if (resolved && existsSync(sourcePath) && statSync(sourcePath).isFile()) continue;
      if (!resolved) {
        const sourceResolved = resolveFile(sourcePath);
        if (sourceResolved) {
          sourceOnly.add(relative(sourceRoot, sourceResolved).replaceAll("\\", "/"));
          continue;
        }
      }
      imports.add(path);
    }
  }
  return { app: [...imports].sort(), sourceOnly: [...sourceOnly].sort() };
}

function importedAppFiles(source: string, template: string): string[] {
  return sharedImports(source, template).app;
}

function sourceOnlyImports(source: string, template: string): string[] {
  return sharedImports(source, template).sourceOnly;
}

it("공유 원본이 가져오는 앱 파일은 고정 목록뿐이다", () => {
  const manifest = readSharedAssets(root);
  if (Array.isArray(manifest)) throw new Error(manifest.join("\n"));
  const asset = manifest.assets.find(({ source }) => source === "shared/nextjs");
  if (!asset) throw new Error("공유 원본 항목이 없다 — shared/nextjs 동기화 항목을 복원한다.");
  for (const target of asset.targets) {
    expect(
      importedAppFiles(
        resolve(root, asset.source),
        resolve(root, "templates", target.template, target.path),
      ),
      "공유 원본이 고정 목록 밖의 앱 파일을 가져온다 — 두 앱에 같은 경로의 앱 파일을 두고 이 목록을 함께 고친다",
    ).toEqual(appFiles);
    expect(
      sourceOnlyImports(
        resolve(root, asset.source),
        resolve(root, "templates", target.template, target.path),
      ),
      "공유 원본에만 있는 파일을 가져온다 — 새 원본은 git add한 뒤 pnpm sync로 사본을 맞춘다",
    ).toEqual([]);
  }
});

it("별칭의 앱 파일과 공유 경로를 가리는 앱 파일을 찾는다", () => {
  const { source, template } = fixture({
    "shared/nextjs/src/lib/imports.ts":
      'import "@/lib/web-only"; import "./shadow"; import "@/lib/common";',
    "shared/nextjs/src/lib/shadow/index.ts": "export {};",
    "shared/nextjs/src/lib/common/index.ts": "export {};",
    "templates/nextjs/src/lib/web-only.ts": "export {};",
    "templates/nextjs/src/lib/shadow.ts": "export {};",
    "templates/nextjs/src/lib/shadow/index.ts": "export {};",
    "templates/nextjs/src/lib/common/index.ts": "export {};",
  });
  expect(importedAppFiles(source, template)).toEqual(["src/lib/shadow.ts", "src/lib/web-only.ts"]);
});

it("대상에서 풀리지 않는 별칭·상대 경로는 경로로 알린다", () => {
  const { source, template } = fixture({
    "shared/nextjs/src/lib/imports.ts":
      'import "@/lib/missing"; import "./absent"; import "./only-source";',
    "shared/nextjs/src/lib/only-source.ts": "export {};",
    "templates/nextjs/src/lib/missing/child.ts": "export {};",
  });
  expect(importedAppFiles(source, template)).toEqual(["src/lib/absent", "src/lib/missing"]);
});

it("저장소 밖 fixture의 절대 경로를 루트와 다시 합치지 않는다", () => {
  const { source, template } = fixture({
    "shared/nextjs/src/lib/imports.ts": 'import "@/lib/app-only"; import "./common";',
    "shared/nextjs/src/lib/common.ts": "export {};",
    "templates/nextjs/src/lib/app-only.ts": "export {};",
    "templates/nextjs/src/lib/common.ts": "export {};",
  });
  expect(importedAppFiles(resolve(root, source), resolve(root, template))).toEqual([
    "src/lib/app-only.ts",
  ]);
});

it("원본에만 있는 import는 앱 파일이 아니라 동기화 누락으로 따로 알린다", () => {
  const { source, template } = fixture({
    "shared/nextjs/src/lib/imports.ts": 'import "./only-source"; import "@/lib/app-only";',
    "shared/nextjs/src/lib/only-source.ts": "export {};",
    "templates/nextjs/src/lib/app-only.ts": "export {};",
  });
  expect(importedAppFiles(source, template)).toEqual(["src/lib/app-only.ts"]);
  expect(sourceOnlyImports(source, template)).toEqual(["src/lib/only-source.ts"]);
});

it("공통 원본은 web 전용 UI를 가져오지 않는다", () => {
  const uiImport =
    /^(@\/components\/|(\.\.?\/)+components\/|\.\/ui\/|@\/lib\/utils|(\.\.?\/)+utils$|lucide-react|class-variance-authority|cn$|@base-ui\/|tailwind)/;
  const found = sourceFiles(resolve(root, "shared/nextjs")).flatMap((file) =>
    ts
      .preProcessFile(readFileSync(file, "utf8"), true, true)
      .importedFiles.filter(({ fileName }) => uiImport.test(fileName))
      .map(({ fileName }) => `${relative(root, file)}: ${fileName}`),
  );
  expect(found, "shared/nextjs가 web 전용 UI를 가져온다 — shared/nextjs-web으로 옮긴다").toEqual(
    [],
  );
});
