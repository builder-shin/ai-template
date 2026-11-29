import {
  admin,
  expect,
  localeName,
  login,
  member,
  sessionCookieName,
  test,
  translator,
} from "./fixtures";

test("관리자는 로그인하면 글 목록으로 가고 로그아웃하면 로그인 화면으로 돌아간다", async ({
  request,
  page,
}) => {
  const t = await translator();
  const { account } = await admin(request);
  await login(page, account);
  await expect(page).toHaveURL("/posts");
  await expect(
    page.getByRole("columnheader", { name: t("resources.posts.fields.title"), exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: t("ra.auth.user_menu"), exact: true }).click();
  await page.getByRole("menuitem", { name: t("ra.auth.logout"), exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("button", { name: t("ra.auth.sign_in"), exact: true })).toBeVisible();
});

test("관리 권한이 없는 계정은 로그인하지 못하고 세션 쿠키가 남지 않는다", async ({
  request,
  page,
  context,
}) => {
  const t = await translator();
  const { account } = await member(request);
  await login(page, account);
  await expect(page.getByRole("alert").filter({ hasText: t("auth.noAdminAccess") })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  expect((await context.cookies()).some((cookie) => cookie.name === sessionCookieName)).toBe(false);
  // page.request는 브라우저 컨텍스트의 쿠키를 함께 보낸다.
  expect((await page.request.get("/bff/session")).status()).toBe(401);
});

test("세션 쿠키는 httpOnly라 페이지 스크립트가 읽지 못한다", async ({ request, page, context }) => {
  const { account } = await admin(request);
  await login(page, account);
  await expect(page).toHaveURL("/posts");
  expect(await page.evaluate(() => document.cookie)).not.toContain(sessionCookieName);
  const cookie = (await context.cookies()).find((item) => item.name === sessionCookieName);
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" });
  expect((await page.request.get("/bff/session")).status()).toBe(200);
});

test("다른 출처의 상태 변경 요청은 403이다", async ({ request, page }) => {
  const { account, owner } = await admin(request);
  await login(page, account);
  await expect(page).toHaveURL("/posts");
  const title = `출처-${crypto.randomUUID()}`;
  const response = await page.request.post("/bff/api/posts", {
    headers: { Origin: "http://evil.test", "Content-Type": "application/vnd.api+json" },
    data: { data: { type: "posts", attributes: { title, body: "", status: "draft" } } },
  });
  expect(response.status()).toBe(403);
  expect(response.headers()["x-bff-reason"]).toBe("origin");
  const { data } = await owner.client.GET("/posts", {
    params: { query: { "filter[q]": title } },
  });
  expect(data!.data).toHaveLength(0);
});

test("English를 고르면 메뉴와 목록 문구가 영어로 바뀐다", async ({ request, page }) => {
  const [ko, en] = [await translator("ko"), await translator("en")];
  const { account } = await admin(request);
  await login(page, account);
  await expect(page).toHaveURL("/posts");
  await page.getByRole("button", { name: await localeName("ko"), exact: true }).click();
  await page.getByRole("menuitemradio", { name: await localeName("en"), exact: true }).click();
  await expect(
    page.getByRole("link", { name: en("resources.posts.name", { smart_count: 2 }), exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("columnheader", { name: en("resources.posts.fields.title"), exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("searchbox", { name: en("ra.action.search") })).toBeVisible();
  await expect(
    page.getByRole("columnheader", { name: ko("resources.posts.fields.title"), exact: true }),
  ).toHaveCount(0);
});
