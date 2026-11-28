import { randomUUID } from "node:crypto";
import { admin, expect, login, test, translator } from "./fixtures";

const permissions = ["admin:access", "roles:read", "roles:manage"] as const;

test("역할을 만들고 권한을 고르면 상세에 권한 설명이 보인다", async ({ request, page }) => {
  const t = await translator();
  const { account } = await admin(request, "ko", permissions);
  const name = `역할-${randomUUID()}`;
  await login(page, account);
  await page.goto("/roles/create");
  await page.getByRole("textbox", { name: t("resources.roles.fields.name") }).fill(name);
  await page
    .getByRole("textbox", { name: t("resources.roles.fields.description") })
    .fill("읽기 전용");
  // 목의 권한 설명이다. 내 권한(roles:read) 안의 것만 줄 수 있다.
  await page.getByRole("checkbox", { name: "Read roles and permissions." }).check();
  await page.getByRole("button", { name: t("ra.action.save"), exact: true }).click();
  await expect(page).toHaveURL(/\/roles\/[0-9a-f-]{36}$/);

  await page.goto(`${new URL(page.url()).pathname}/show`);
  const main = page.getByRole("main");
  await expect(main.getByText(name, { exact: true })).toBeVisible();
  await expect(main.getByText("Read roles and permissions.", { exact: true })).toBeVisible();
  await expect(main.getByText("roles:read", { exact: true })).toBeVisible();
});

test("시스템 역할 상세에는 삭제 버튼이 없다", async ({ request, page }) => {
  const t = await translator();
  const { account, seed } = await admin(request, "ko", permissions);
  const remove = page.getByRole("button", { name: t("ra.action.delete"), exact: true });
  const save = page.getByRole("button", { name: t("ra.action.save"), exact: true });
  const { data } = await seed.client.GET("/roles", {
    params: { query: { "filter[q]": "member" } },
  });
  const system = data!.data.find((role) => role.attributes.name === "member")!;
  expect(system.attributes.isSystem).toBe(true);
  await login(page, account);

  await page.goto(`/roles/${system.id}`);
  await expect(save).toBeVisible();
  // 같은 canAccess 경로의 보기 링크와 권한 목록까지 그린 뒤에 본다. member는 posts:create를 가진다.
  await expect(page.getByRole("link", { name: t("ra.action.show"), exact: true })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Write posts." })).toBeChecked();
  await expect(remove).toHaveCount(0);

  // 대조: 일반 역할은 편집 화면에 삭제 버튼이 있고 지우면 목록으로 간다.
  const created = await seed.client.POST("/roles", {
    body: {
      data: {
        type: "roles",
        attributes: { name: `삭제-${randomUUID()}`, permissions: ["roles:read"] },
      },
    },
  });
  await page.goto(`/roles/${created.data!.data.id}`);
  await remove.click();
  await page.getByRole("button", { name: t("ra.action.confirm"), exact: true }).click();
  await expect(page).toHaveURL("/roles");
});
