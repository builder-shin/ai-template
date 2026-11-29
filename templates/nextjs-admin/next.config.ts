import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_SERVER } from "next/constants";
import { exitOnInvalidEnv } from "./src/lib/env/startup";
import { findWorkspaceRoot } from "./scripts/workspace-root";

const withNextIntl = createNextIntlPlugin("./src/lib/i18n/request.ts");

export default function nextConfig(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER || phase === PHASE_PRODUCTION_SERVER) {
    exitOnInvalidEnv(process.env);
  }
  return withNextIntl({
    agentRules: false,
    // E2E 고정 화면(page.fixture.tsx)은 E2E_FIXTURES=1 빌드에만 싣는다. 운영 빌드에는 그 경로가 없다.
    pageExtensions: ["tsx", "ts", ...(process.env.E2E_FIXTURES === "1" ? ["fixture.tsx"] : [])],
    ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" } : {}),
    turbopack: { root: findWorkspaceRoot(import.meta.dirname) },
    outputFileTracingRoot: findWorkspaceRoot(import.meta.dirname),
  });
}
