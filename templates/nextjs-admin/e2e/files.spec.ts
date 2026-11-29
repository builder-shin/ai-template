import { randomUUID } from "node:crypto";
import { admin, expect, login, member, test, translator } from "./fixtures";

const permissions = ["admin:access", "files:read", "users:read"] as const;
// 1x1 투명 PNG
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

test("파일 목록은 소유자·크기를 보이고 상세에서 내려받기 링크를 준다", async ({
  request,
  page,
}) => {
  const t = await translator();
  const { owner, userId } = await member(request);
  const filename = `file-${randomUUID()}.png`;
  // 회원이 API로 올린다: 생성 → presigned PUT → ready
  const created = await owner.client.POST("/files", {
    body: {
      data: {
        type: "files",
        attributes: { filename, contentType: "image/png", size: png.length },
      },
    },
  });
  expect(created.response.status).toBe(201);
  const { id, meta } = created.data!.data;
  const upload = meta!.upload!;
  const put = await request.fetch(upload.url, {
    method: upload.method,
    headers: upload.headers,
    data: png,
  });
  expect(put.ok()).toBe(true);
  const ready = await owner.client.PATCH("/files/{id}", {
    params: { path: { id } },
    body: { data: { type: "files", id, attributes: { status: "ready" } } },
  });
  expect(ready.response.status).toBe(200);

  const { account } = await admin(request, "ko", permissions);
  await login(page, account);
  await expect(page.getByRole("link", { name: t("resources.files.name") })).toBeVisible();
  await page.goto(`/files?filter=${encodeURIComponent(JSON.stringify({ ownerId: userId }))}`);
  const row = page.getByRole("row").filter({ hasText: filename });
  await expect(row).toContainText("관리 테스트");
  // 화면과 같은 Intl 형식이다(ko는 "68byte").
  const size = new Intl.NumberFormat("ko", {
    style: "unit",
    unit: "byte",
    notation: "compact",
    unitDisplay: "narrow",
  }).format(png.length);
  await expect(row).toContainText(size);
  await expect(row).toContainText(t("resources.files.status.ready"));

  await row.click();
  await expect(page).toHaveURL(`/files/${id}/show`);
  const main = page.getByRole("main");
  const download = main.getByRole("link", { name: filename });
  const href = new URL((await download.getAttribute("href"))!);
  expect(href.protocol).toMatch(/^https?:$/);
  // 서명 URL로 실제 파일을 받는다.
  const body = await request.get(href.href);
  expect(body.ok()).toBe(true);
  expect(Buffer.compare(await body.body(), png)).toBe(0);
  await expect(main.getByRole("img", { name: filename })).toBeVisible();
});
