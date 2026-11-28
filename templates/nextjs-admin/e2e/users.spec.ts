import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { admin, apiLogin, expect, login, test, translator } from "./fixtures";

type Owner = Awaited<ReturnType<typeof admin>>["seed"];

const permissions = ["admin:access", "users:read", "users:manage", "roles:read"] as const;
const rows = (page: Page, text: string) => page.getByRole("row").filter({ hasText: text });

/** 관리자 권한 안의 역할. 내 권한을 넘는 역할은 주거나 뺄 수 없다(403). */
async function role(seed: Owner, name: string) {
  const { data } = await seed.client.POST("/roles", {
    body: { data: { type: "roles", attributes: { name, permissions: ["roles:read"] } } },
  });
  return data!.data.id;
}

async function user(owner: Owner, name: string, roleId: string) {
  const { data, response } = await owner.client.POST("/users", {
    body: {
      data: {
        type: "users",
        attributes: {
          email: `user-${randomUUID()}@example.com`,
          password: "admin-test-password", // betterleaks:allow 사유: E2E 테스트 계정
          name,
        },
        relationships: { roles: { data: [{ type: "roles", id: roleId }] } },
      },
    },
  });
  expect(response.status).toBe(201);
  return data!.data.id;
}

async function search(page: Page, text: string) {
  const t = await translator();
  await page.goto("/users");
  await page.getByRole("searchbox", { name: t("ra.action.search") }).fill(text);
  await expect(rows(page, text)).toHaveCount(1);
}

test("사용자를 만들면 상세에 역할이 보이고 그 계정으로 API 로그인이 된다", async ({
  request,
  page,
}) => {
  const t = await translator();
  const { account, seed } = await admin(request, "ko", permissions);
  const roleName = `역할-${randomUUID()}`;
  await role(seed, roleName);
  const created = {
    email: `created-${randomUUID()}@example.com`,
    password: "created-user-password", // betterleaks:allow 사유: E2E 테스트 계정
  };
  await login(page, account);
  await page.goto("/users/create");
  await page.getByRole("textbox", { name: t("resources.users.fields.email") }).fill(created.email);
  await page
    // 보이기 전환 버튼도 같은 말로 시작하므로 입력 칸만 고른다.
    .getByLabel(new RegExp(`^${t("resources.users.fields.password")}`))
    .and(page.locator("input"))
    .fill(created.password);
  await page.getByRole("textbox", { name: t("resources.users.fields.name") }).fill("새 사용자");
  await page.getByRole("combobox", { name: t("resources.users.fields.locale") }).click();
  await page.getByRole("option", { name: t("locale.en"), exact: true }).click();
  await page
    .getByRole("combobox", { name: t("resources.users.fields.roleIds") })
    .fill(roleName.slice(0, 12));
  await page.getByRole("option", { name: roleName, exact: true }).click();
  await page.getByRole("button", { name: t("ra.action.save"), exact: true }).click();
  await expect(page).toHaveURL(/\/users\/[0-9a-f-]{36}$/);

  await page.goto(`${new URL(page.url()).pathname}/show`);
  const main = page.getByRole("main");
  await expect(main.getByText(created.email, { exact: true })).toBeVisible();
  await expect(main.getByText(roleName, { exact: true })).toBeVisible();
  await expect(main.getByText(t("locale.en"), { exact: true })).toBeVisible();
  // 비밀번호는 화면에 다시 보이지 않는다.
  await expect(page.getByText(created.password)).toHaveCount(0);
  await apiLogin(request, created);
});

test("사용자를 비활성화하고 역할을 바꾸면 목록 상태와 상세 역할이 바뀐다", async ({
  request,
  page,
}) => {
  const t = await translator();
  const { account, seed } = await admin(request, "ko", permissions);
  const before = `이전-${randomUUID()}`;
  const after = `이후-${randomUUID()}`;
  const name = `수정-${randomUUID()}`;
  const id = await user(seed, name, await role(seed, before));
  await role(seed, after);
  await login(page, account);
  await page.goto(`/users/${id}`);
  const roles = page.getByRole("combobox", { name: t("resources.users.fields.roleIds") });
  await expect(page.getByText(before, { exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: t("resources.users.fields.status") }).click();
  await page
    .getByRole("option", { name: t("resources.users.status.deactivated"), exact: true })
    .click();
  // 토큰의 제거 버튼 이름은 "<역할 이름> 제거"다(Astryx Tokenizer).
  const token = page.getByRole("button", { name: new RegExp(`^${before}`) });
  await token.click();
  await expect(token).toHaveCount(0);
  await roles.fill(after.slice(0, 12));
  await page.getByRole("option", { name: after, exact: true }).click();
  await page.getByRole("button", { name: t("ra.action.save"), exact: true }).click();
  await expect(page).toHaveURL("/users");

  await search(page, name);
  await expect(rows(page, name)).toContainText(t("resources.users.status.deactivated"));
  await page.goto(`/users/${id}/show`);
  const main = page.getByRole("main");
  await expect(main.getByText(after, { exact: true })).toBeVisible();
  await expect(main.getByText(before, { exact: true })).toHaveCount(0);
});

test("자기 자신은 삭제하지 못하고 오류 알림이 보인다", async ({ request, page }) => {
  const t = await translator();
  const { account, seed, userId } = await admin(request, "ko", permissions);
  const remove = page.getByRole("button", { name: t("ra.action.delete"), exact: true });
  const confirm = page.getByRole("button", { name: t("ra.action.confirm"), exact: true });
  await login(page, account);

  await page.goto(`/users/${userId}`);
  await remove.click();
  await confirm.click();
  await expect(page.getByText(t("errors.permission.denied")).first()).toBeVisible();
  await expect(page).toHaveURL(`/users/${userId}`);
  await search(page, account.email);
  await expect(rows(page, account.email)).toContainText(t("resources.users.status.active"));

  // 대조: 다른 사용자는 지워지고 목록에 탈퇴로 남는다.
  const name = `삭제-${randomUUID()}`;
  const id = await user(seed, name, await role(seed, `삭제역할-${randomUUID()}`));
  await page.goto(`/users/${id}`);
  await remove.click();
  await confirm.click();
  await expect(page).toHaveURL("/users");
  // 탈퇴하면 이름·이메일을 지우므로 id 필터로 찾는다.
  await page.goto(`/users?filter=${encodeURIComponent(JSON.stringify({ id }))}`);
  await expect(rows(page, t("resources.users.status.deleted"))).toHaveCount(1);
});
