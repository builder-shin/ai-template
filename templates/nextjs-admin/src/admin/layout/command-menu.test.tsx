// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createI18nProvider, testTheme } from "../../../scripts/test/admin-render";
import {
  Admin,
  Layout,
  memoryStore,
  Resource,
  TestMemoryRouter,
  testDataProvider,
  Title,
} from "..";

afterEach(cleanup);

const page = (text: string) =>
  function Page() {
    return <Title title={text} />;
  };

function setup(canAccess: (p: { resource?: string; action: string }) => boolean = () => true) {
  const authProvider = {
    login: async () => undefined,
    logout: vi.fn(async () => undefined),
    checkAuth: async () => undefined,
    checkError: async () => undefined,
    getIdentity: async () => ({ id: "u1", fullName: "관리자" }),
    canAccess: async (p: { resource?: string; action: string }) => canAccess(p),
  };
  render(
    <TestMemoryRouter initialEntries={["/posts"]}>
      <Admin
        authProvider={authProvider}
        dataProvider={testDataProvider()}
        i18nProvider={createI18nProvider()}
        theme={testTheme}
        store={memoryStore()}
        layout={Layout}
      >
        <Resource name="posts" list={page("글 목록")} create={page("글 만들기")} />
        <Resource name="users" list={page("사용자 목록")} options={{ group: "관리" }} />
      </Admin>
    </TestMemoryRouter>,
  );
  return { authProvider, user: userEvent.setup() };
}

const open = () => screen.findByRole("dialog");

it("opens with Ctrl+K and Meta+K", async () => {
  const { user } = setup();
  await screen.findByRole("button", { name: "검색" });
  await user.keyboard("{Control>}k{/Control}");
  expect(await open()).toBeTruthy();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await user.keyboard("{Meta>}k{/Meta}");
  expect(await open()).toBeTruthy();
});

it("opens with the physical K key while Korean input reports another key", async () => {
  setup();
  const button = await screen.findByRole("button", { name: "검색" });
  expect(button.getAttribute("aria-keyshortcuts")).toBe("Meta+K Control+K");
  fireEvent.keyDown(document.body, { code: "KeyK", key: "ㅏ", ctrlKey: true });
  expect(await open()).toBeTruthy();
});

it("ignores Ctrl+Shift+K", async () => {
  setup();
  await screen.findByRole("button", { name: "검색" });
  fireEvent.keyDown(document.body, { code: "KeyK", key: "K", ctrlKey: true, shiftKey: true });
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("opens from the top bar search button", async () => {
  const { user } = setup();
  await user.click(await screen.findByRole("button", { name: "검색" }));
  expect(await open()).toBeTruthy();
});

it("names the search field with the translated label", async () => {
  const { user } = setup();
  await user.click(await screen.findByRole("button", { name: "검색" }));
  const dialog = await open();
  const field = await within(dialog).findByRole("combobox", { name: "검색" });
  expect(field.getAttribute("aria-label")).toBe("검색");
});

it("opens while a text input has focus and restores focus on Escape", async () => {
  const { user } = setup();
  const button = await screen.findByRole("button", { name: "검색" });
  await user.click(button);
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  const input = document.createElement("input");
  document.body.append(input);
  input.focus();
  await user.keyboard("{Control>}k{/Control}");
  expect(await open()).toBeTruthy();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(document.activeElement).toBe(input);
  input.remove();
});

it("lists only resources the user can list", async () => {
  const { user } = setup(({ resource, action }) => !(resource === "users" && action === "list"));
  await user.click(await screen.findByRole("button", { name: "검색" }));
  const dialog = await open();
  expect(await screen.findByRole("option", { name: "글" })).toBeTruthy();
  expect(dialog.textContent).not.toContain("사용자");
  expect(dialog.textContent).not.toContain("관리");
});

it("create items only when canAccess(create) and the resource has create", async () => {
  const { user } = setup(({ action }) => action !== "create");
  await user.click(await screen.findByRole("button", { name: "검색" }));
  const dialog = await open();
  await screen.findByRole("option", { name: "글" });
  expect(dialog.textContent).not.toContain("만들기");
  cleanup();
  setup();
  await userEvent.click(await screen.findByRole("button", { name: "검색" }));
  expect(await screen.findByRole("option", { name: /글 만들기/ })).toBeTruthy();
  expect(screen.queryByRole("option", { name: /사용자 만들기/ })).toBeNull();
});

it("selecting a resource navigates to its list", async () => {
  const { user } = setup();
  await user.click(await screen.findByRole("button", { name: "검색" }));
  expect((await open()).textContent).toContain("관리");
  await user.click(await screen.findByRole("option", { name: "사용자" }));
  expect(await screen.findByText("사용자 목록")).toBeTruthy();
});

it("selecting logout calls the auth provider logout", async () => {
  const { authProvider, user } = setup();
  await user.click(await screen.findByRole("button", { name: "검색" }));
  await user.click(await screen.findByRole("option", { name: /로그아웃/ }));
  await waitFor(() => expect(authProvider.logout).toHaveBeenCalled());
});
