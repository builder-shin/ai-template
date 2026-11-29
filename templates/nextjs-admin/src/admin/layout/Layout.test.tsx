// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createI18nProvider, testTheme } from "../../../scripts/test/admin-render";
import {
  Admin,
  memoryStore,
  Resource,
  TestMemoryRouter,
  testDataProvider,
  Title,
  type Store,
} from "..";

afterEach(cleanup);

function setup(store: Store = memoryStore()) {
  const authProvider = {
    login: async () => undefined,
    logout: vi.fn(async () => undefined),
    checkAuth: async () => undefined,
    checkError: async () => undefined,
    getIdentity: async () => ({ id: "u1", fullName: "관리자" }),
    canAccess: async ({ resource }: { resource?: string }) => resource === "posts",
  };
  render(
    <TestMemoryRouter initialEntries={["/posts"]}>
      <Admin
        authProvider={authProvider}
        dataProvider={testDataProvider()}
        i18nProvider={createI18nProvider()}
        theme={testTheme}
        store={store}
      >
        <Resource name="posts" list={() => <Title title="app.title" />} />
        <Resource name="users" list={() => null} />
      </Admin>
    </TestMemoryRouter>,
  );
  return { authProvider, store, user: userEvent.setup() };
}

it("메뉴는 canAccess가 허용한 리소스만 보여 주고 사용자 메뉴에서 로그아웃한다", async () => {
  const { authProvider, user } = setup();

  expect(await screen.findByRole("link", { name: "글" })).toBeTruthy();
  await waitFor(() => expect(screen.queryByRole("link", { name: "사용자" })).toBeNull());

  await user.click(await screen.findByRole("button", { name: "프로필" }));
  await user.click(await screen.findByRole("menuitem", { name: "로그아웃" }));
  await waitFor(() => expect(authProvider.logout).toHaveBeenCalledTimes(1));
});

it("LocalesMenuButton으로 English를 고르면 화면 문구가 영어로 바뀐다", async () => {
  const { user } = setup();

  await user.click(await screen.findByRole("button", { name: "프로필" }));
  expect(await screen.findByRole("menuitem", { name: "로그아웃" })).toBeTruthy();
  await user.keyboard("{Escape}");

  await user.click(screen.getByRole("button", { name: "한국어" }));
  await user.click(await screen.findByRole("menuitemradio", { name: "English" }));

  await user.click(await screen.findByRole("button", { name: "Profile" }));
  expect(await screen.findByRole("menuitem", { name: "Logout" })).toBeTruthy();
});

it("ToggleThemeButton은 theme 저장소 값을 light와 dark로 바꾼다", async () => {
  const { store, user } = setup();
  const button = await screen.findByRole("button", { name: "라이트·다크 모드 전환" });

  await user.click(button);
  expect(store.getItem("theme")).toBe("dark");
  await user.click(button);
  expect(store.getItem("theme")).toBe("light");
});

it("Title은 앱 바의 TitlePortal에 번역한 제목을 그린다", async () => {
  setup();

  await waitFor(() =>
    expect(document.getElementById("react-admin-title")?.textContent).toBe("관리"),
  );
});
