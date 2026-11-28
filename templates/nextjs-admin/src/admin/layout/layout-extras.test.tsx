// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { onlineManager } from "@tanstack/react-query";
import { renderAdmin, renderAdminApp, toastTexts } from "../../../scripts/test/admin-render";
import {
  CheckForApplicationUpdate,
  LoadingIndicator,
  Menu,
  MenuItemLink,
  Notification,
  RecordContextProvider,
  ReferenceField,
  Resource,
  Sidebar,
  testDataProvider,
  useCloseNotification,
  useGetList,
  useNotify,
} from "..";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// Astryx는 숨길 때 행을 접고 transitionend 뒤에 지운다. jsdom은 전환이 없어 그 이벤트를 직접 쏜다.
function finishToastTransitions() {
  for (const row of document.querySelectorAll("[data-toast-id]")) {
    const event = new Event("transitionend", { bubbles: true });
    Object.defineProperty(event, "propertyName", { value: "grid-template-rows" });
    fireEvent(row, event);
  }
}

it("dashboard가 있으면 메뉴 맨 위에 대시보드 항목이 있다", async () => {
  renderAdminApp(<Resource name="posts" list={() => null} />, {
    dashboard: () => <p>대시보드 화면</p>,
  });

  await screen.findByText("대시보드 화면");
  const dashboard = await screen.findByRole("link", { name: "대시보드" });
  expect(dashboard.getAttribute("href")).toBe("/");
  expect(dashboard.getAttribute("aria-current")).toBe("page");
  const names = screen.getAllByRole("link").map((link) => link.textContent);
  expect(names.indexOf("대시보드")).toBeLessThan(names.indexOf("글"));
});

it("MenuItemLink는 현재 경로면 선택 상태이고 단축키를 보인다", async () => {
  renderAdmin(
    <Sidebar>
      <Menu>
        <MenuItemLink to="/posts" primaryText="Posts" keyboardShortcut="G>P" />
        <MenuItemLink to="/users" primaryText="Users" />
      </Menu>
    </Sidebar>,
    { initialEntries: ["/users"] },
  );
  const posts = () => screen.getByRole("link", { name: /Posts/ });

  expect(screen.getByRole("link", { name: "Users" }).getAttribute("aria-current")).toBe("page");
  expect(posts().getAttribute("aria-current")).toBeNull();
  expect(posts().textContent).toContain("G");
  expect(posts().textContent).toContain("P");

  // react-hotkeys-hook처럼 G 다음 P를 누르면 그 항목으로 간다.
  await userEvent.setup().keyboard("gp");
  await waitFor(() => expect(posts().getAttribute("aria-current")).toBe("page"));
});

function Fetching() {
  useGetList("posts");
  return null;
}

it("LoadingIndicator는 요청 중이면 스피너, 아니면 새로고침 버튼이다", async () => {
  let resolve: (value: { data: []; total: number }) => void = () => undefined;
  const dataProvider = testDataProvider({
    getList: () =>
      new Promise((done) => {
        resolve = done as typeof resolve;
      }),
  });
  // 앱 바처럼 화면보다 먼저 그려 요청이 시작되기 전에 쿼리 캐시를 구독한다.
  renderAdmin(
    <>
      <LoadingIndicator />
      <Fetching />
    </>,
    { dataProvider },
  );

  expect(await screen.findByRole("progressbar", { name: "진행 중" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "새로고침" })).toBeNull();
  await act(async () => resolve({ data: [], total: 0 }));
  expect(await screen.findByRole("button", { name: "새로고침" })).toBeTruthy();
  expect(screen.queryByRole("progressbar", { name: "진행 중" })).toBeNull();
});

it("CheckForApplicationUpdate는 응답 해시가 바뀌면 업데이트 알림을 띄운다", async () => {
  const pages = ["<html>v1</html>", "<html>v1</html>", "<html>v2</html>"];
  const fetch = vi.fn(async () => new Response(pages.shift() ?? "<html>v2</html>"));
  vi.stubGlobal("fetch", fetch);
  renderAdmin(
    <>
      <CheckForApplicationUpdate interval={20} disabled={false} url="/index.html" />
      <Notification />
    </>,
  );

  await waitFor(() => expect(toastTexts("새 버전이 있습니다.")).not.toHaveLength(0));
  expect(fetch).toHaveBeenCalledWith("/index.html", undefined);
  expect(screen.getByRole("button", { name: "앱 다시 불러오기", hidden: true })).toBeTruthy();
});

function Closable() {
  const close = useCloseNotification();
  return (
    <>
      <p>닫을 수 있는 알림</p>
      <button onClick={close}>알림 닫기</button>
    </>
  );
}

function NotifyClosable() {
  const notify = useNotify();
  return <button onClick={() => notify(<Closable />, { autoHideDuration: null })}>알리기</button>;
}

it("useCloseNotification은 떠 있는 알림을 닫는다", async () => {
  renderAdmin(
    <>
      <NotifyClosable />
      <Notification />
    </>,
  );
  fireEvent.click(screen.getByRole("button", { name: "알리기" }));
  // Astryx가 토스트를 aria-live 영역에도 옮겨 적으므로 토스트 카드의 버튼만 누른다.
  const [close] = (
    await screen.findAllByRole("button", { name: "알림 닫기", hidden: true })
  ).filter((button) => !button.closest("[aria-live]"));
  fireEvent.click(close!);
  act(finishToastTransitions);

  await waitFor(() => expect(toastTexts("닫을 수 있는 알림")).toHaveLength(0));
});

it("참조 필드는 연결이 없어 요청이 멈추면 기본 Offline을 보인다", async () => {
  onlineManager.setOnline(false);
  try {
    renderAdmin(
      <RecordContextProvider value={{ id: 1, author_id: 7 }}>
        <ReferenceField source="author_id" reference="users" />
      </RecordContextProvider>,
      // 다시 연결하면 멈춘 요청이 시험 뒤에 이어 실행되므로 getMany가 있어야 한다.
      { dataProvider: testDataProvider({ getMany: async () => ({ data: [{ id: 7 }] }) as never }) },
    );
    expect(await screen.findByText("연결되어 있지 않아 데이터를 받지 못했습니다.")).toBeTruthy();
  } finally {
    onlineManager.setOnline(true);
  }
});
