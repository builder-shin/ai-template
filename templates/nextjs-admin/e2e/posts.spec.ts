import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { admin, astryxKo, expect, login, test, translator } from "./fixtures";
import { mockOrigin, targetName } from "./targets";

type Owner = Awaited<ReturnType<typeof admin>>["owner"];

async function post(owner: Owner, title: string, status: "draft" | "published" = "draft") {
  const result = await owner.client.POST("/posts", {
    body: { data: { type: "posts", attributes: { title, body: "골든 본문", status } } },
  });
  expect(result.response.status).toBe(201);
  return result.data!.data;
}

async function status(owner: Owner, id: string) {
  return owner.client
    .GET("/posts/{id}", { params: { path: { id } } })
    .then(({ response }) => response.status)
    .catch((error: { status: number }) => error.status);
}

const rows = (page: Page, prefix: string) => page.getByRole("row").filter({ hasText: prefix });

test("목록은 검색·상태 필터·제목 정렬·페이지 이동을 한다", async ({ request, page }) => {
  const t = await translator();
  const { account, owner } = await admin(request);
  const prefix = `목록-${randomUUID()}`;
  // 작성 순서가 제목 순서와 어느 방향으로도 같지 않아야 정렬을 구별한다(작성일 역순 첫 행은 -04).
  for (const index of [5, 0, 10, 3, 8, 1, 6, 9, 2, 7, 4])
    await post(
      owner,
      `${prefix}-${String(index).padStart(2, "0")}`,
      index === 5 ? "published" : "draft",
    );
  await login(page, account);
  await expect(page).toHaveURL("/posts");

  const firstPage = page.getByText(t("app.navigation.page_of", { page: 1, pages: 2 }), {
    exact: true,
  });
  await page.getByRole("searchbox", { name: t("ra.action.search") }).fill(prefix);
  // 필터 없는 첫 쪽에도 방금 만든 글 10개가 보이므로, 늦게 적용된 검색이 뒤의 쪽 이동·정렬을 1쪽으로 되돌리지 않게 반영을 기다린다.
  await expect(page).toHaveURL(/filter=/);
  await expect(rows(page, prefix)).toHaveCount(10);
  await expect(rows(page, prefix).first()).toContainText(`${prefix}-04`);
  await page.getByRole("button", { name: await astryxKo("@astryx.pagination.next") }).click();
  await expect(rows(page, prefix)).toHaveCount(1);
  await expect(rows(page, prefix)).toContainText(`${prefix}-05`);

  const sortRequest = (sort: string) =>
    page.waitForRequest((item) => {
      const url = new URL(item.url());
      return url.searchParams.has("filter[q]") && url.searchParams.get("sort") === sort;
    });
  const title = page.getByRole("button", { name: t("resources.posts.fields.title"), exact: true });
  let sorted = sortRequest("title");
  await title.click();
  expect((await sorted).url()).toContain("filter%5Bq%5D");
  await expect(firstPage).toBeVisible();
  await expect(rows(page, prefix).first()).toContainText(`${prefix}-00`);
  await expect(rows(page, prefix).last()).toContainText(`${prefix}-09`);
  sorted = sortRequest("-title");
  await title.click();
  await sorted;
  await expect(firstPage).toBeVisible();
  await expect(rows(page, prefix).first()).toContainText(`${prefix}-10`);
  await expect(rows(page, prefix).last()).toContainText(`${prefix}-01`);

  // 상태 필터는 도구 줄의 칩이다. 누르면 팝오버에 상태 선택 입력이 열린다.
  await page.getByRole("button", { name: t("resources.posts.fields.status"), exact: true }).click();
  await page.getByRole("combobox", { name: t("resources.posts.fields.status") }).click();
  await page
    .getByRole("option", { name: t("resources.posts.status.published"), exact: true })
    .click();
  await expect(rows(page, prefix)).toHaveCount(1);
  await expect(rows(page, prefix)).toContainText(`${prefix}-05`);
});

test("저장한 검색 메뉴의 쿼리 저장은 저장 대화상자의 이름 칸에 초점을 준다", async ({
  request,
  page,
}) => {
  const t = await translator();
  const { account } = await admin(request);
  await login(page, account);
  await expect(page).toHaveURL("/posts");
  await page.getByRole("searchbox", { name: t("ra.action.search") }).fill(`저장-${randomUUID()}`);
  await expect(page).toHaveURL(/filter=/);
  // 저장한 검색 메뉴는 필터 칩 줄의 끝에 있다.
  await page.getByRole("button", { name: t("ra.saved_queries.label"), exact: true }).click();
  await page.getByRole("menuitem", { name: t("ra.saved_queries.new_label"), exact: true }).click();
  const dialog = page.getByRole("dialog", { name: t("ra.saved_queries.new_dialog_title") });
  await expect(
    dialog.getByRole("textbox", { name: t("ra.saved_queries.query_name") }),
  ).toBeFocused();
});

test("글을 만들면 편집 화면으로 가고 목록에 보인다", async ({ request, page }) => {
  const t = await translator();
  const { account } = await admin(request);
  const title = `생성-${randomUUID()}`;
  await login(page, account);
  await expect(page).toHaveURL("/posts");
  await page.getByRole("link", { name: t("ra.action.create"), exact: true }).click();
  await expect(page).toHaveURL("/posts/create");
  await page.getByRole("textbox", { name: t("resources.posts.fields.title") }).fill(title);
  await page.getByRole("textbox", { name: t("resources.posts.fields.body") }).fill("새 본문");
  await page.getByRole("button", { name: t("ra.action.save"), exact: true }).click();
  await expect(page).toHaveURL(/\/posts\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("textbox", { name: t("resources.posts.fields.title") })).toHaveValue(
    title,
  );
  await page.getByRole("link", { name: t("resources.posts.name"), exact: true }).click();
  await expect(rows(page, title)).toContainText(t("resources.posts.status.draft"));
});

test("글을 고치면 목록에 바뀐 제목이 보인다", async ({ request, page }) => {
  const t = await translator();
  const { account, owner } = await admin(request);
  const record = await post(owner, `수정-${randomUUID()}`);
  const title = `고침-${randomUUID()}`;
  await login(page, account);
  await expect(page).toHaveURL("/posts");
  await page.goto(`/posts/${record.id}`);
  const input = page.getByRole("textbox", { name: t("resources.posts.fields.title") });
  await expect(input).toHaveValue(record.attributes.title);
  await input.fill(title);
  await page.getByRole("button", { name: t("ra.action.save"), exact: true }).click();
  await expect(page).toHaveURL("/posts");
  await expect(rows(page, title)).toHaveCount(1);
  await expect(rows(page, record.attributes.title)).toHaveCount(0);
});

test("상세 화면은 작성자 이름과 상태 이름을 보여 준다", async ({ request, page }) => {
  const t = await translator();
  const { account, owner, userId } = await admin(request);
  const name = `작성자-${randomUUID()}`;
  await owner.client.PATCH("/me", {
    body: { data: { type: "users", id: userId, attributes: { name } } },
  });
  const record = await post(owner, `상세-${randomUUID()}`, "published");
  await login(page, account);
  await expect(page).toHaveURL("/posts");
  await page.goto(`/posts/${record.id}/show`);
  const main = page.getByRole("main");
  await expect(main.getByText(record.attributes.title, { exact: true })).toBeVisible();
  await expect(main.getByText(name, { exact: true })).toBeVisible();
  await expect(
    main.getByText(t("resources.posts.status.published"), { exact: true }),
  ).toBeVisible();
});

// 1x1 투명 PNG
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

test("커버 이미지를 올리면 상세에 이미지가 보인다", async ({ request, page }) => {
  const t = await translator();
  const { account } = await admin(request);
  const title = `커버-${randomUUID()}`;
  await login(page, account);
  await expect(page).toHaveURL("/posts");
  await page.goto("/posts/create");
  await page.getByRole("textbox", { name: t("resources.posts.fields.title") }).fill(title);
  await page
    .locator(".ra-input-coverImageId input[type=file]")
    .setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: png });
  await expect(page.getByRole("img", { name: "cover.png" })).toBeVisible();
  await page.getByRole("button", { name: t("ra.action.save"), exact: true }).click();
  await expect(page).toHaveURL(/\/posts\/[0-9a-f-]{36}$/);
  // 저장한 id는 편집 화면에서 files 참조로 다시 그린다.
  await expect(page.getByRole("img", { name: "cover.png" })).toBeVisible();

  await page.goto(`${new URL(page.url()).pathname}/show`);
  const image = page.getByRole("main").getByRole("img", { name: "cover.png" });
  await expect(image).toBeVisible();
  const src = new URL((await image.getAttribute("src"))!);
  expect(src.protocol).toMatch(/^https?:$/);
  if (targetName() === "mock") {
    expect(src.origin).toBe(new URL(mockOrigin).origin);
    expect(src.pathname).toMatch(/^\/_storage\//);
  }
  // 브라우저가 실제로 내려받아 그렸다.
  expect(await image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(1);
});

test("삭제는 실행 취소하면 남고, 알림이 끝나면 API에서 사라진다", async ({ request, page }) => {
  const t = await translator();
  const { account, owner } = await admin(request);
  const record = await post(owner, `삭제-${randomUUID()}`);
  await login(page, account);
  await expect(page).toHaveURL("/posts");
  await page.goto(`/posts/${record.id}`);
  const remove = page.getByRole("button", { name: t("ra.action.delete"), exact: true });
  const undo = page.getByRole("button", { name: t("ra.action.undo"), exact: true });

  await remove.click();
  await expect(page).toHaveURL("/posts");
  await undo.click();
  await expect(undo).toHaveCount(0);
  await expect(rows(page, record.attributes.title)).toHaveCount(1);
  expect(await status(owner, record.id)).toBe(200);

  await page.goto(`/posts/${record.id}`);
  await remove.click();
  await expect(page).toHaveURL("/posts");
  await expect(undo).toBeVisible();
  // 토스트는 포인터가 올라 있으면 닫히지 않는다. 삭제 버튼 자리에 토스트가 겹칠 수 있어 포인터를 치운다.
  await page.mouse.move(0, 0);
  await expect(undo).toHaveCount(0, { timeout: 10_000 });
  await expect.poll(() => status(owner, record.id)).toBe(404);
});
