// @vitest-environment jsdom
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
