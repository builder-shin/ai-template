import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { verifyFrontendDependencies } from "../../src/verify-templates/dependencies.ts";
import { stringify } from "yaml";

const repos: string[] = [];
afterEach(() => {
  for (const repo of repos.splice(0)) rmSync(repo, { recursive: true, force: true });
});
function fixture(web: unknown, admin: unknown) {
  const root = mkdtempSync(join(tmpdir(), "aitpl-dependency-versions-"));
  repos.push(root);
  for (const [name, pkg] of [
    ["nextjs", web],
    ["nextjs-admin", admin],
  ] as const) {
    const dir = join(root, "templates", name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "package.json"), JSON.stringify(pkg));
  }
  return root;
}

it("두 프론트의 공통 의존성 버전이 같으면 통과한다", () => {
  expect(
    verifyFrontendDependencies(
      fixture(
        {
          dependencies: { next: "16.3.8", extra: "1.0.0" },
          devDependencies: { vitest: "5.0.1" },
          pnpm: { overrides: { typescript: "6.0.3" } },
        },
        {
          dependencies: { next: "16.3.8" },
          devDependencies: { vitest: "5.0.1" },
          pnpm: { overrides: { typescript: "6.0.3" } },
        },
      ),
    ),
  ).toEqual([]);
});

it.each(["dependencies", "devDependencies", "overrides"])(
  "%s의 차이에 두 버전과 수정 방법을 알린다",
  (section) => {
    const web =
      section === "overrides"
        ? { pnpm: { overrides: { typescript: "6.0.3" } } }
        : { [section]: { typescript: "6.0.3" } };
    const admin =
      section === "overrides"
        ? { pnpm: { overrides: { typescript: "6.0.4" } } }
        : { [section]: { typescript: "6.0.4" } };
    const problems = verifyFrontendDependencies(fixture(web, admin));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("6.0.3");
    expect(problems[0]).toContain("6.0.4");
    expect(problems[0]).toMatch(/typescript.*—.*같은 버전/);
  },
);

it("의존성 구역이 달라도 같은 패키지는 같은 버전이어야 한다", () => {
  expect(
    verifyFrontendDependencies(
      fixture({ dependencies: { next: "16.3.8" } }, { devDependencies: { next: "16.3.9" } }),
    ),
  ).toHaveLength(1);
});

it("두 앱의 같은 override가 원래 선언 버전과 달라도 허용한다", () => {
  const pkg = { dependencies: { package: "1.0.0" }, overrides: { package: "1.0.1" } };
  expect(verifyFrontendDependencies(fixture(pkg, pkg))).toEqual([]);
});

it.each(["minimumReleaseAge", "overrides"])(
  "workspace 설정의 차이에 두 값과 수정 방법을 알린다: %s",
  (key) => {
    const root = fixture({}, {});
    const left = {
      minimumReleaseAge: 1440,
      allowBuilds: { sharp: true },
      overrides: { typescript: "6.0.3" },
    };
    const right = { ...left, [key]: key === "minimumReleaseAge" ? 0 : { changed: true } };
    for (const [name, settings] of [
      ["nextjs", left],
      ["nextjs-admin", right],
    ] as const)
      writeFileSync(join(root, "templates", name, "pnpm-workspace.yaml"), stringify(settings));
    const problems = verifyFrontendDependencies(root);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(key);
    expect(problems[0]).toContain(JSON.stringify(left[key as keyof typeof left]));
    expect(problems[0]).toContain(JSON.stringify(right[key as keyof typeof right]));
    expect(problems[0]).toMatch(/—.*pnpm-workspace.yaml.*잠금 파일/);
  },
);

it("workspace의 키 순서는 해석을 바꾸지 않는다", () => {
  const root = fixture({}, {});
  writeFileSync(
    join(root, "templates/nextjs/pnpm-workspace.yaml"),
    "allowBuilds: { sharp: true, esbuild: true }\n",
  );
  writeFileSync(
    join(root, "templates/nextjs-admin/pnpm-workspace.yaml"),
    "allowBuilds: { esbuild: true, sharp: true }\n",
  );
  expect(verifyFrontendDependencies(root)).toEqual([]);
});

it("allowBuilds는 한 프론트에만 있는 키를 허용하고 같은 키의 값이 다르면 거절한다", () => {
  const root = fixture({}, {});
  const policy = { minimumReleaseAge: 1440, overrides: { typescript: "6.0.3" } };
  writeFileSync(
    join(root, "templates/nextjs/pnpm-workspace.yaml"),
    stringify({ ...policy, allowBuilds: { sharp: true, esbuild: true } }),
  );
  writeFileSync(
    join(root, "templates/nextjs-admin/pnpm-workspace.yaml"),
    stringify({ ...policy, allowBuilds: { sharp: false, "@astryxdesign/core": false } }),
  );
  expect(verifyFrontendDependencies(root)).toEqual([
    "allowBuilds.sharp: nextjs=true, nextjs-admin=false — 같은 키의 빌드 허용 값을 맞춘다",
  ]);
});

it("실제 저장소의 두 프론트는 공통 의존성과 workspace 정책이 맞는다", () => {
  expect(verifyFrontendDependencies(join(import.meta.dirname, "../../.."))).toEqual([]);
});
