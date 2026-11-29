import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse, stringify } from "yaml";
import { record, validateCompose } from "../../src/web-e2e/config.ts";
import { createPlan, appCommand } from "../../src/web-e2e/plan.ts";

const root = resolve(import.meta.dirname, "../../..");
const plan = createPlan("offline-admin", root, "admin");
const compose = () => readFileSync(resolve(root, plan.composeFile), "utf8");

describe("admin 전용 스택", () => {
  it("web과 프로젝트·이미지·실행 환경·포트를 공유하지 않는다", () => {
    expect(plan.project).toBe("ai-template-admin-e2e-offline-admin");
    expect(plan.composeFile).toBe("scripts/compose/nextjs-admin-e2e-fastapi.yaml");
    expect(plan.env).toEqual({ ADMIN_E2E_RUN_ID: "offline-admin", COMPOSE_DISABLE_ENV_FILE: "1" });
    expect(plan.appEnv).toEqual({
      E2E_TARGET: "fastapi",
      APP_URL: "http://localhost:3101",
      API_BASE_URL: "http://127.0.0.1:18101/api/v1",
      NEXT_PUBLIC_REALTIME_URL: "http://127.0.0.1:18101",
      E2E_MAILPIT_URL: "http://127.0.0.1:28126",
      E2E_RECENT_LOGIN_SECONDS: "10",
      E2E_SEED_ADMIN_EMAIL: "admin-e2e-admin@example.com",
      E2E_SEED_ADMIN_PASSWORD: "admin-e2e-only-admin-password", // betterleaks:allow 전용 스택의 가짜 비밀번호
    });
    const web = createPlan("offline-admin", root);
    expect(plan.ports.map(({ port }) => port)).toEqual([3101, 18101, 28434, 28126]);
    for (const { port } of plan.ports)
      expect(web.ports.map((item) => item.port)).not.toContain(port);
    expect(plan.commands.removeImage).toEqual([
      "docker",
      "image",
      "rm",
      "ai-template-admin-e2e-fastapi:offline-admin",
    ]);
    expect(appCommand(plan, "pnpm.exe")).toEqual([
      "pnpm.exe",
      "--dir",
      resolve(root, "templates/nextjs-admin"),
      "test:e2e",
    ]);
  });

  it("admin 계획의 앱 명령은 templates/nextjs-admin의 test:e2e이고 시드 두 변수를 준다", () => {
    const nestjs = createPlan("offline-admin", root, "admin", "nestjs");
    expect(appCommand(nestjs, "pnpm")).toEqual([
      "pnpm",
      "--dir",
      resolve(root, "templates/nextjs-admin"),
      "test:e2e",
    ]);
    expect(nestjs.appEnv).toMatchObject({
      E2E_TARGET: "nestjs",
      E2E_SEED_ADMIN_EMAIL: "admin-e2e-admin@example.com",
      E2E_SEED_ADMIN_PASSWORD: "admin-e2e-only-admin-password", // betterleaks:allow 전용 스택의 가짜 비밀번호
    });
    expect(nestjs.appEnv).not.toHaveProperty("E2E_OAUTH_URL");
    // 실행기는 E2E_FIXTURES를 따로 주지 않는다. test:e2e의 webServer가 고정 화면 빌드를 켠다.
    const pkg = record(
      JSON.parse(readFileSync(resolve(root, "templates/nextjs-admin/package.json"), "utf8")),
    );
    expect(record(pkg.scripts)["test:e2e"]).toBe("playwright test");
    expect(
      readFileSync(resolve(root, "templates/nextjs-admin/playwright.config.ts"), "utf8"),
    ).toMatch(/webServer: \{[\s\S]*NODE_ENV: "production",\s*E2E_FIXTURES: "1",/);
  });

  it("독립 compose를 검증하고 OAuth 서비스 없이 모든 설정을 명시한다", () => {
    expect(() => {
      validateCompose(compose(), plan);
    }).not.toThrow();
    const services = record(record(parse(compose(), { merge: true })).services);
    expect(services).not.toHaveProperty("oauth");
    const fields = readFileSync(
      resolve(root, "templates/fastapi/src/app/core/config.py"),
      "utf8",
    ).matchAll(/^ {4}([a-z][a-z_]+): /gm);
    for (const [, field] of fields)
      expect(record(services.api).environment).toHaveProperty(field?.toUpperCase() ?? "");
  });

  it.each([
    ["ports", ["0.0.0.0:18101:8000"]],
    ["env_file", ".env"],
    ["image", "ai-template-web-e2e-fastapi:other"],
  ])("API 설정 거절 (%s)", (key, value) => {
    const doc = record(parse(compose(), { merge: true }));
    expect(() => {
      validateCompose(stringify(doc), plan);
    }).not.toThrow();
    record(record(doc.services).api)[key] = value;
    expect(() => {
      validateCompose(stringify(doc), plan);
    }).toThrow();
  });

  it.each([
    ["FRONTEND_URL", "http://localhost:3100"],
    ["REALTIME_ALLOWED_ORIGINS", "http://localhost:3001"],
    ["STORAGE_ALLOWED_ORIGINS", "http://localhost:3000"],
    ["SEED_ADMIN_EMAIL", "admin@example.com"],
    ["SEED_ADMIN_PASSWORD", "admin-password"], // betterleaks:allow 예시 비밀번호
    ["RECENT_LOGIN_SECONDS", "600"],
    ["RATE_LIMIT_LOGIN_IP", "5"],
    ["RATE_LIMIT_GLOBAL", "5"],
    ["RATE_LIMIT_LOGIN_IDENTIFIER", "5"],
    ["RATE_LIMIT_REGISTRATION_IP", "5"],
    ["RATE_LIMIT_MAIL_IP", "5"],
    ["RATE_LIMIT_MAIL_EMAIL", "5"],
    ["RATE_LIMIT_PASSWORD_CHANGE_USER", "5"],
    ["API_URL", "http://127.0.0.1:18100"],
    ["S3_PUBLIC_ENDPOINT_URL", "http://127.0.0.1:28433"],
    ["OAUTH_REDIRECT_URIS", "http://localhost:3100/oauth/callback"],
    ["OAUTH_GOOGLE_AUTHORIZE_URL", "http://127.0.0.1:28180/google/authorize"],
    ["OAUTH_KAKAO_TOKEN_URL", "http://oauth:8080/kakao/token"],
    ["OAUTH_NAVER_PROFILE_URL", "http://oauth:8080/naver/userinfo"],
  ])("환경 설정 거절 (%s)", (key, value) => {
    const doc = record(parse(compose(), { merge: true }));
    expect(() => {
      validateCompose(stringify(doc), plan);
    }).not.toThrow();
    record(record(record(doc.services).api).environment)[key] = value;
    expect(() => {
      validateCompose(stringify(doc), plan);
    }).toThrow();
  });

  it("web compose 또는 개발 프로젝트로 바꾼 계획을 거절한다", () => {
    expect(() => {
      validateCompose(compose(), { ...plan, project: "fastapi" });
    }).toThrow();
    expect(() => {
      validateCompose(compose(), { ...plan, composeFile: createPlan("web").composeFile });
    }).toThrow();
  });
});

it.each(["external", "name", "mount", "service", "infra-image"])(
  "전용 자원 경계를 벗어난 설정을 거절한다 (%s)",
  (kind) => {
    const doc = record(parse(compose(), { merge: true }));
    expect(() => {
      validateCompose(stringify(doc), plan);
    }).not.toThrow();
    const services = record(doc.services);
    if (kind === "external") record(doc.volumes)["postgres-data"] = { external: true };
    if (kind === "name") record(doc.volumes)["postgres-data"] = { name: "fastapi_postgres-data" };
    if (kind === "mount")
      record(services.postgres).volumes = ["../../templates/fastapi:/var/lib/postgresql"];
    if (kind === "service") services.oauth = { image: "ghcr.io/navikt/mock-oauth2-server:6.0.3" };
    if (kind === "infra-image") record(services.postgres).image = "postgres:latest";
    expect(() => {
      validateCompose(stringify(doc), plan);
    }).toThrow();
  },
);
