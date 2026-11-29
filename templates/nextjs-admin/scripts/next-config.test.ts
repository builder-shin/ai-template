import { spawnSync } from "node:child_process";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { describe, expect, it } from "vitest";

function pageExtensions(env: Record<string, string | undefined>) {
  // 별도 프로세스로 실제 설정 모듈이 그 환경에서 내는 값을 읽는다.
  const script = `import config from "./next.config.ts";
    process.stdout.write(JSON.stringify(config(${JSON.stringify(PHASE_PRODUCTION_BUILD)}).pageExtensions));`;
  const result = spawnSync(
    process.execPath,
    ["--import", "tsx", "--input-type=module", "--eval", script],
    {
      cwd: new URL("../", import.meta.url),
      env: { ...process.env, NODE_ENV: "production", ...env },
      encoding: "utf8",
      timeout: 10000,
      windowsHide: true,
    },
  );
  expect(result.status, result.stderr).toBe(0);
  return JSON.parse(result.stdout) as string[];
}

describe("E2E 고정 화면 페이지 확장자", () => {
  it("E2E_FIXTURES가 없으면 fixture.tsx를 페이지 확장자로 쓰지 않는다", () => {
    expect(pageExtensions({ E2E_FIXTURES: undefined })).toEqual(["tsx", "ts"]);
    expect(pageExtensions({ E2E_FIXTURES: "0" })).toEqual(["tsx", "ts"]);
  });

  it("E2E_FIXTURES=1이면 fixture.tsx를 페이지 확장자로 쓴다", () => {
    expect(pageExtensions({ E2E_FIXTURES: "1" })).toEqual(["tsx", "ts", "fixture.tsx"]);
  });
});
