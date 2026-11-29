import type { APIRequestContext, Page } from "@playwright/test";
import { admin, expect, login, test, translator } from "./fixtures";
import { observeRealtime } from "./realtime";

test("역할의 권한을 빼면 화면 이동 없이 만들기 버튼이 사라진다", async ({ request, page }) => {
  const t = await translator();
  const { account, seed, roleId } = await admin(request, "ko", [
    "admin:access",
    "posts:create",
    "posts:manage",
    "users:read",
  ]);
  const realtime = observeRealtime(page);
  await login(page, account);
  await expect(page).toHaveURL("/posts");
  // 만들기 버튼은 posts:create의 canAccess로 그린다(G8).
  const create = page.getByRole("link", { name: t("ra.action.create"), exact: true });
  await expect(create).toBeVisible();
  await expect.poll(() => realtime.connected).toBe(true);
  const url = page.url();

  const { response } = await seed.client.PATCH("/roles/{id}", {
    params: { path: { id: roleId } },
    body: {
      data: {
        type: "roles",
        id: roleId,
        attributes: { permissions: ["admin:access", "posts:manage", "users:read"] },
      },
    },
  });
  expect(response.status).toBe(200);
  await expect.poll(() => realtime.received.has("me.updated")).toBe(true);
  await expect(create).toBeHidden();
  expect(page.url()).toBe(url);
});

async function signedIn(
  page: Page,
  request: APIRequestContext,
  permissions: Parameters<typeof admin>[2],
) {
  const fixture = await admin(request, "ko", permissions);
  const realtime = observeRealtime(page);
  await login(page, fixture.account);
  await expect(page).toHaveURL("/posts");
  await expect.poll(() => realtime.connected).toBe(true);
  return { ...fixture, realtime };
}

test("비활성화된 계정의 열린 화면은 로그인으로 간다", async ({ page, request }) => {
  const { seed, userId, realtime } = await signedIn(page, request, [
    "admin:access",
    "posts:manage",
  ]);
  const { response } = await seed.client.PATCH("/users/{id}", {
    params: { path: { id: userId } },
    body: { data: { type: "users", id: userId, attributes: { status: "deactivated" } } },
  });
  expect(response.status).toBe(200);
  await expect.poll(() => realtime.received.has("session.revoked")).toBe(true);
  await expect(page).toHaveURL("/login");
});

test("admin:access를 빼면 열린 화면이 로그인으로 간다", async ({ page, request }) => {
  const { seed, roleId, realtime } = await signedIn(page, request, [
    "admin:access",
    "posts:manage",
  ]);
  const { response } = await seed.client.PATCH("/roles/{id}", {
    params: { path: { id: roleId } },
    body: { data: { type: "roles", id: roleId, attributes: { permissions: ["posts:manage"] } } },
  });
  expect(response.status).toBe(200);
  await expect.poll(() => realtime.received.has("me.updated")).toBe(true);
  await expect(page).toHaveURL("/login");
});
