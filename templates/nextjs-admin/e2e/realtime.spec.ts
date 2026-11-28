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
