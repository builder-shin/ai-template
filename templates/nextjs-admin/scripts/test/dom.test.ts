// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

it("dialog close()는 열린 dialog에서만 close 이벤트를 보낸다", () => {
  const dialog = document.createElement("dialog");
  const onClose = vi.fn();
  dialog.addEventListener("close", onClose);

  dialog.close();
  expect(onClose).not.toHaveBeenCalled();

  dialog.showModal();
  dialog.close();
  dialog.close();
  expect(onClose).toHaveBeenCalledTimes(1);
});

it("계산 스타일의 사용자 정의 속성은 선언이 없으면 깊은 곳에서도 바로 빈 값이다", () => {
  let leaf: Element = document.body;
  for (let i = 0; i < 30; i++) leaf = leaf.appendChild(document.createElement("div"));
  const sheet = document.head.appendChild(document.createElement("style"));
  try {
    const started = performance.now();
    expect(getComputedStyle(leaf).getPropertyValue("--missing")).toBe("");
    expect(performance.now() - started).toBeLessThan(500);

    // 조상 inline style과 문서 규칙의 값은 jsdom 그대로 물려받는다.
    (leaf.parentElement as HTMLElement).style.setProperty("--inline", "1px");
    expect(getComputedStyle(leaf).getPropertyValue("--inline")).toBe("1px");
    sheet.textContent = "@media all { body { --rule: 2px; } }";
    expect(getComputedStyle(leaf).getPropertyValue("--rule")).toBe("2px");
  } finally {
    // 단언이 실패해도 다음 시험에 규칙과 div를 남기지 않는다.
    sheet.remove();
    document.body.replaceChildren();
  }
});

// 대화 상자 안에서는 Astryx가 dialog 안의 모달 알림 영역에 옮겨 적는다.
it.each(["data-astryx-live-region", "data-astryx-modal-live-region"])(
  "*ByText는 Astryx 알림 영역(%s)에 옮겨 적은 같은 문구를 건너뛴다",
  (attribute) => {
    const field = document.body.appendChild(document.createElement("p"));
    const region = document.body.appendChild(document.createElement("div"));
    region.setAttribute(attribute, "assertive");
    try {
      field.textContent = region.textContent = "필수 항목";
      expect(screen.getByText("필수 항목")).toBe(field);
    } finally {
      field.remove();
      region.remove();
    }
  },
);
