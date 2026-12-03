import { admin, expect, login, test, translator } from "./fixtures";

const permissions = ["admin:access", "audit-logs:read", "users:read"] as const;

test("감사 로그는 행위 필터와 행위자 이름을 보이고 상세로 간다", async ({ request, page }) => {
  const t = await translator();
  const { account, userId } = await admin(request, "ko", permissions);
  const succeeded = t("resources.audit-logs.action.session.login_succeeded");
  await login(page, account);
  await expect(page.getByRole("link", { name: t("resources.audit-logs.name") })).toBeVisible();

  // 다른 시나리오의 기록과 섞이지 않게 내 계정의 기록만 본다. 행위는 화면의 필터로 고른다.
  await page.goto(`/audit-logs?filter=${encodeURIComponent(JSON.stringify({ actorId: userId }))}`);
  // 행위 필터는 도구 줄의 칩이다. "행위자" 칩(URL의 actorId 값이 붙는다)과 겹치지 않게 이름을 정확히 맞춘다.
  await page
    .getByRole("button", { name: t("resources.audit-logs.fields.action"), exact: true })
    .click();
  const filtered = page.waitForRequest((item) => {
    const url = new URL(item.url());
    return url.searchParams.get("filter[action]") === "session.login_succeeded";
  });
  // "행위자" 필터도 보이므로 이름을 정확히 맞춘다.
  await page
    .getByRole("combobox", { name: t("resources.audit-logs.fields.action"), exact: true })
    .click();
  await page.getByRole("option", { name: succeeded, exact: true }).click();
  // 열린 팝오버가 표 행을 가리지 않게 닫는다.
  await page.keyboard.press("Escape");
  expect(new URL((await filtered).url()).searchParams.get("filter[actor]")).toBe(userId);

  const rows = page.getByRole("row").filter({ hasText: succeeded });
  await expect(rows.first()).toContainText(account.name);
  // 행 가운데는 행위자·대상 링크일 수 있어 행위 칸을 누른다.
  await rows.first().getByText(succeeded, { exact: true }).click();
  await expect(page).toHaveURL(/\/audit-logs\/[^/]+\/show$/);
  const main = page.getByRole("main");
  // 목록이 사라지고 상세의 metadata 칸이 그려진 뒤에 본다.
  await expect(main.getByText(t("resources.audit-logs.fields.metadata"))).toBeVisible();
  await expect(main.getByText(succeeded, { exact: true })).toBeVisible();
  await expect(main.getByRole("link", { name: account.name })).toBeVisible();
  // 대상은 로그인한 사용자 자신이다.
  await expect(main.getByRole("link", { name: new RegExp(userId) })).toHaveAttribute(
    "href",
    `/users/${userId}/show`,
  );
});
