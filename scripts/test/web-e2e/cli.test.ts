import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const cli = fileURLToPath(new URL("../../src/web-e2e/cli.ts", import.meta.url));
const run = (...args: string[]) =>
  spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });

it.each([
  [["--help"], "pnpm web-e2e"],
  [["admin", "--help"], "pnpm admin-e2e"],
  [["admin", "-h"], "pnpm admin-e2e"],
])("%j는 사용법을 출력하고 0으로 끝난다", (args, command) => {
  const result = run(...args);
  expect(result.status, result.stderr).toBe(0);
  expect(result.stdout).toContain(`사용법: ${command} <fastapi|nestjs>`);
});

it("백엔드가 없으면 사용법을 오류로 출력하고 1로 끝난다", () => {
  const result = run("admin");
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("사용법: pnpm admin-e2e");
});
