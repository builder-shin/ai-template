import type { Locator, Page } from "@playwright/test";
import { getFieldLabelTranslationArgs } from "ra-core";
import { listReorderKo } from "../src/admin/core/astryx-ko";
import { expect, test, translator } from "./fixtures";

// E2E_FIXTURES=1 빌드에만 있는 고정 화면이다(src/app/e2e-fixtures). 인증 없이 메모리 데이터로 그린다.
const fixture = "/e2e-fixtures/widgets";

/** 고정 화면 리소스의 필드 이름. ra-core가 머리글·입력 이름에 쓰는 것과 같은 번역이다. */
async function fieldLabel(source: string) {
  const t = await translator();
  return t(...getFieldLabelTranslationArgs({ source, resource: "widgets" }));
}

// Astryx List 끌기 손잡이의 이름은 "순서 바꾸기" 동사 뒤에 항목 이름이 붙는다(aria-labelledby).
const reorderHandle = (scope: Locator, label: string) =>
  scope.getByRole("button", {
    name: `${listReorderKo["@astryx.list.reorderHandleVerb"]} ${label}`,
    exact: true,
  });

/** 실제 포인터로 끈다. 놓을 자리는 대상 항목의 위쪽 가장자리다. */
async function drag(page: Page, from: Locator, to: Locator) {
  // hover는 열리는 서랍·Popover의 움직임이 멈출 때까지 기다린 뒤 요소 가운데로 포인터를 옮긴다.
  await to.hover();
  const end = (await to.boundingBox())!;
  await from.hover();
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + 1, { steps: 10 });
  await page.mouse.up();
}

test("RichTextField는 운영 빌드에서도 내용을 자기 상자 안에 가둔다", async ({ page }) => {
  await page.goto(`${fixture}/1/show`);
  const section = page.locator("section.ra-rich-text");
  await expect(section.getByText("넘침")).toBeVisible();

  const style = await section.evaluate((element) => {
    const computed = getComputedStyle(element);
    return {
      contain: computed.contain,
      overflowX: computed.overflowX,
      overflowY: computed.overflowY,
      isolation: computed.isolation,
      position: computed.position,
    };
  });
  expect(style.contain.split(" ")).toContain("paint");
  expect(style).toMatchObject({
    overflowX: "clip",
    overflowY: "clip",
    isolation: "isolate",
    position: "relative",
  });

  // 밑줄이 칸 밖으로 나가면 뷰포트 귀퉁이가 그 본문의 자손이 된다.
  const corners = await section.evaluate((element) => {
    const [right, bottom] = [innerWidth - 1, innerHeight - 1];
    return [
      [0, 0],
      [right, 0],
      [0, bottom],
      [right, bottom],
    ].map(([x, y]) => element.contains(document.elementFromPoint(x!, y!)));
  });
  expect(corners).toEqual([false, false, false, false]);
});

test("RichTextInput 툴바는 방향키로 초점을 옮기고 이미지 손잡이로 크기를 바꾼다", async ({
  page,
}) => {
  const t = await translator();
  await page.goto(`${fixture}/1`);
  const toolbar = page.getByRole("toolbar", { name: t("ra.tiptap.toolbar") });
  const controls = toolbar.getByRole("button");
  await controls.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(controls.nth(1)).toBeFocused();
  // 서식 묶음의 끝에서도 툴바의 다음 묶음으로 넘어간다.
  await toolbar.getByRole("button", { name: t("ra.tiptap.code") }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(toolbar.getByRole("button", { name: t("ra.tiptap.color") })).toBeFocused();

  const editor = page.getByRole("textbox", { name: await fieldLabel("body") });
  await editor.getByText("본문").click();
  page.once("dialog", (dialog) => {
    expect(dialog.type()).toBe("prompt");
    void dialog.accept("/icon.svg");
  });
  await toolbar.getByRole("button", { name: t("ra.tiptap.image") }).click();
  const image = editor.getByRole("img");
  await expect(image).toBeVisible();
  const before = (await image.boundingBox())!.width;

  await image.click();
  // Tiptap 3.35.1 Image resize가 그리는 손잡이(ResizableNodeView의 data-resize-handle).
  const handle = editor.locator('[data-resize-handle="bottom-right"]');
  const box = (await handle.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 80, { steps: 10 });
  await page.mouse.up();

  await expect.poll(async () => (await image.boundingBox())!.width).not.toBe(before);
});

test("열 선택 Popover에서 끌어 열 순서를 바꾼다", async ({ page }) => {
  const t = await translator();
  const [name, price] = [await fieldLabel("name"), await fieldLabel("price")];
  await page.goto(fixture);
  const headers = page.getByRole("columnheader");
  await expect(headers.first()).toHaveText(name);

  await page.getByRole("button", { name: t("ra.action.select_columns") }).click();
  const popover = page.getByRole("dialog", { name: t("ra.action.select_columns") });
  await drag(page, reorderHandle(popover, price), reorderHandle(popover, name));

  await expect(headers.nth(0)).toHaveText(price);
  await expect(headers.nth(1)).toHaveText(name);
});

test("Inspector 서랍에서 끌어 항목 순서를 바꾼다", async ({ page }) => {
  const t = await translator();
  const [name, price] = [await fieldLabel("name"), await fieldLabel("price")];
  await page.goto(`${fixture}/create`);
  const inputs = page.getByRole("main").getByRole("textbox");
  await expect(inputs.first()).toHaveAccessibleName(name);

  await page.getByRole("button", { name: t("ra.configurable.configureMode") }).click();
  // 제목과 폼 두 영역 중 폼의 편집 버튼을 누른다.
  await page
    .getByRole("button", { name: new RegExp(`${t("ra.configurable.SimpleForm.title")}\\)$`) })
    .click();
  const drawer = page.getByRole("dialog", { name: t("ra.configurable.inspector.title") });
  await drag(page, reorderHandle(drawer, price), reorderHandle(drawer, name));

  await expect(inputs.nth(0)).toHaveAccessibleName(price);
  await expect(inputs.nth(1)).toHaveAccessibleName(name);
});
