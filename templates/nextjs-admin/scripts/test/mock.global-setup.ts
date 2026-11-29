import type { TestProject } from "vitest/node";
import { resolve } from "node:path";
import { resolveContractPaths } from "../gen-config.mjs";
import { startMock } from "./mock-server";

declare module "vitest" {
  export interface ProvidedContext {
    mockBaseUrl: string;
    contractOpenapi: string;
  }
}

export default async function setup(project: TestProject) {
  const mock = await startMock({
    env: (base) => ({
      FRONTEND_URL: base,
      RATE_LIMIT_GLOBAL: "10000",
      RATE_LIMIT_LOGIN_IP: "1000",
      RATE_LIMIT_LOGIN_IDENTIFIER: "1000",
      RATE_LIMIT_REGISTRATION_IP: "1000",
      RATE_LIMIT_MAIL_IP: "1000",
    }),
  });
  project.provide("mockBaseUrl", mock.base);
  // 조합에서는 계약이 앱 밖에 있으므로 gen.config.json의 위치를 따른다.
  project.provide(
    "contractOpenapi",
    resolveContractPaths(resolve(import.meta.dirname, "../..")).openapi,
  );
  return mock.stop;
}
