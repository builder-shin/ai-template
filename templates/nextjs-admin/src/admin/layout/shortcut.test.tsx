// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, renderHook, screen, waitFor } from "@testing-library/react";
import { renderAdmin } from "../../../scripts/test/admin-render";
import { Menu, MenuItemLink, Sidebar } from "..";
import { useKeyboardShortcut } from "./useKeyboardShortcut";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const press = (init: KeyboardEventInit) => fireEvent.keyDown(document, init);

it("단축키는 event.code로 맞춰 한글 입력 상태에서도 동작한다", () => {
  const handler = vi.fn();
  renderHook(() => useKeyboardShortcut("G>P", handler));
  press({ key: "ㅎ", code: "KeyG" });
  press({ key: "Process", code: "KeyP" });
  expect(handler).toHaveBeenCalledTimes(1);
});

it("단축키 순서는 수식키만 누른 keydown으로 끊기지 않고 반복 keydown은 무시한다", () => {
  const handler = vi.fn();
  renderHook(() => useKeyboardShortcut("G>P", handler));
  press({ key: "g", code: "KeyG" });
  press({ key: "Meta", code: "MetaLeft", metaKey: true });
  press({ key: "p", code: "KeyP" });
  expect(handler).toHaveBeenCalledTimes(1);

  const single = vi.fn();
  renderHook(() => useKeyboardShortcut("R", single));
  press({ key: "r", code: "KeyR" });
  press({ key: "r", code: "KeyR", repeat: true });
  expect(single).toHaveBeenCalledTimes(1);
});

it("MenuItemLink 단축키는 항목을 눌러 onClick을 부른다", async () => {
  const onClick = vi.fn();
  renderAdmin(
    <Sidebar>
      <Menu>
        <MenuItemLink to="/posts" primaryText="Posts" keyboardShortcut="G>P" onClick={onClick} />
        <MenuItemLink to="/users" primaryText="Users" />
      </Menu>
    </Sidebar>,
    { initialEntries: ["/users"] },
  );
  press({ key: "g", code: "KeyG" });
  press({ key: "p", code: "KeyP" });
  expect(onClick).toHaveBeenCalledTimes(1);
  await waitFor(() =>
    expect(screen.getByRole("link", { name: /Posts/ }).getAttribute("aria-current")).toBe("page"),
  );
});

it("MenuItemLink의 end는 to의 pathname으로 정해 search가 붙은 대시보드가 모든 경로에서 선택되지 않는다", () => {
  renderAdmin(
    <Sidebar>
      <Menu>
        <MenuItemLink to={{ pathname: "/", search: "?x=1" }} primaryText="Home" />
      </Menu>
    </Sidebar>,
    { initialEntries: ["/posts"] },
  );
  expect(screen.getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBeNull();
});
