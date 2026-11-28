import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";
import { parse } from "yaml";
import { selectFrontendSteps, writeFrontendConfiguration } from "../src/frontend-config.ts";
import { temporaryFolder, write } from "./helpers.ts";

it.each([{ label: "web", frontends: ["web"] }])(
  "앱 목록에 맞춰 package·turbo·CI를 쓴다 ($label)",
  ({ frontends }) => {
    const root = temporaryFolder();
    for (const file of ["package.json", "turbo.json", ".github/workflows/ci.yml"])
      write(
        root,
        file,
        readFileSync(resolve(import.meta.dirname, "../assets/combo", file), "utf8"),
      );
    writeFrontendConfiguration(root, frontends);
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };
    const turbo = JSON.parse(readFileSync(join(root, "turbo.json"), "utf8")) as {
      tasks: Record<string, { dependsOn?: string[]; cache?: boolean; inputs?: string[] }>;
    };
    const workflow = parse(readFileSync(join(root, ".github/workflows/ci.yml"), "utf8")) as {
      jobs: { check: { steps: { run?: string }[] } };
    };
    const runs = workflow.jobs.check.steps.flatMap((step) => (step.run ? [step.run] : []));
    for (const app of ["web"]) {
      const present = frontends.includes(app);
      for (const command of ["dev", "fix", "test", "gen"]) {
        expect(pkg.scripts[command]?.includes(`--filter=${app}`)).toBe(present);
        expect(pkg.scripts[command]).toContain("--filter=api");
      }
      for (const command of ["check", "test", "gen"])
        expect(Object.hasOwn(turbo.tasks, `${app}#${command}`)).toBe(present);
      if (present) {
        expect(turbo.tasks[`${app}#gen`]?.dependsOn).toEqual(["api#gen"]);
        expect(turbo.tasks[`${app}#gen`]?.cache).toBe(false);
        expect(turbo.tasks[`${app}#check`]?.inputs).toContain("$TURBO_ROOT$/apps/api/openapi.json");
      }
      expect(runs.includes(`pnpm --filter ${app} exec playwright install-deps chromium`)).toBe(
        present,
      );
      expect(runs.includes(`docker build -f apps/${app}/Dockerfile .`)).toBe(present);
    }
  },
);

it.each([
  { label: "web", frontends: ["web"], expected: ["api", "web-space", "web-equals", "web-image"] },
  {
    label: "web, mobile",
    frontends: ["web", "mobile"],
    expected: ["api", "web-space", "web-equals", "mobile", "both", "multiline", "web-image"],
  },
])("CI의 모든 필터와 이미지 경로를 선택한다 ($label)", ({ frontends, expected }) => {
  const steps = [
    { name: "api", run: "pnpm --filter=api run test" },
    { name: "web-space", run: "pnpm --filter web run check" },
    { name: "web-equals", run: "pnpm --filter=web run check" },
    { name: "mobile", run: "pnpm --filter=mobile run check" },
    { name: "both", run: "pnpm --filter=web --filter mobile run test" },
    {
      name: "multiline",
      run: "pnpm --filter api run test\npnpm --filter=mobile run test\npnpm --filter web run test",
    },
    { name: "web-image", run: "docker build --file=apps/web/Dockerfile ." },
  ];
  const result = parse(
    selectFrontendSteps(JSON.stringify({ jobs: { check: { steps } } }), frontends),
  ) as {
    jobs: { check: { steps: { name: string }[] } };
  };
  expect(result.jobs.check.steps.map(({ name }) => name)).toEqual(expected);
});
