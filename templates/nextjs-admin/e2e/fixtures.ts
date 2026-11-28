import { registerHooks } from "node:module";
import { test, expect, type Page, type APIRequestContext } from "@playwright/test";
import { appSessionCookieName } from "../src/lib/app-config.mjs";
import { adapterName, createTarget, targetName, targetEnvironment } from "./targets";
import type { components } from "../src/lib/api/schema";

type PermissionCode = components["schemas"]["PermissionCode"];

export { test, expect };
export const sessionCookieName = appSessionCookieName("production");

/** Node의 테스트 worker에서만 server-only 표식을 비운다. 앱 빌드는 경계를 유지한다. */
async function withTestHooks<T>(load: () => Promise<T>) {
  const hook = registerHooks({
    resolve(specifier, context, next) {
      if (specifier === "server-only")
        return {
          url: new URL("../scripts/test/server-only.ts", import.meta.url).href,
          shortCircuit: true,
        };
      if (specifier.endsWith(".json")) {
        const importAttributes = { type: "json" };
        return { ...next(specifier, { ...context, importAttributes }), importAttributes };
      }
      return next(specifier, context);
    },
  });
  try {
    return await load();
  } finally {
    hook.deregister();
  }
}
const fixtures = () => withTestHooks(() => import("../scripts/test/admin-fixture"));

/** 화면 문구는 앱의 i18nProvider 카탈로그에서 읽는다(기본 ko). */
export async function translator(locale: "ko" | "en" = "ko") {
  const { createI18nProvider } = await withTestHooks(() => import("../src/providers/i18n"));
  const provider = createI18nProvider();
  await provider.changeLocale(locale);
  return provider.translate;
}

function accountOptions(request: APIRequestContext) {
  const name = targetName();
  const env = targetEnvironment(name);
  const target = createTarget(name, request);
  return {
    origin: new URL(env.API_BASE_URL!).origin,
    options: {
      mailLink: target.mailLink,
      ...(adapterName(name) === "fastapi"
        ? {
            seedAccount: {
              email: env.E2E_SEED_ADMIN_EMAIL!,
              password: env.E2E_SEED_ADMIN_PASSWORD!,
            },
          }
        : {}),
    },
  };
}

export async function member(request: APIRequestContext, locale: "ko" | "en" = "ko") {
  const { origin, options } = accountOptions(request);
  return (await fixtures()).memberFixture(origin, locale, options);
}
export async function admin(
  request: APIRequestContext,
  locale: "ko" | "en" = "ko",
  permissions: readonly PermissionCode[] = [
    "admin:access",
    "posts:create",
    "posts:manage",
    "users:read",
  ],
) {
  const { origin, options } = accountOptions(request);
  return (await fixtures()).partialAdminFixture(origin, locale, permissions, options);
}
/** 화면 밖에서 그 계정으로 API 세션을 받는다. 실패하면 던진다. */
export async function apiLogin(
  request: APIRequestContext,
  account: { email: string; password: string },
) {
  const { origin } = accountOptions(request);
  return (await fixtures()).seedFixture(origin, account);
}
export async function login(page: Page, account: { email: string; password: string }) {
  const t = await translator();
  await page.goto("/login");
  await page.getByRole("textbox", { name: t("ra.auth.username") }).fill(account.email);
  await page.getByRole("textbox", { name: t("ra.auth.password") }).fill(account.password);
  await page.getByRole("button", { name: t("ra.auth.sign_in"), exact: true }).click();
}
