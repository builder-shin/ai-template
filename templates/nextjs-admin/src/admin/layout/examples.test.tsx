// @vitest-environment jsdom
// Admin·레이아웃·인증 부품의 react-admin 5.15.7 문서 첫 Usage 예제다(D4).
// MUI 요소(Typography·IconButton·Drawer·Toolbar·Box·MenuItem)는 기본 요소나 Astryx로 바꿨다.
import { DropdownMenuItem } from "@astryxdesign/core/DropdownMenu";
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route } from "react-router-dom";
import { useState, type ReactNode } from "react";
import {
  createI18nProvider,
  memoryDataProvider,
  renderAdmin,
  renderAdminApp,
  testTheme,
  ignoreConsole,
} from "../../../scripts/test/admin-render";
import {
  Admin,
  AppBar,
  Button,
  CheckForApplicationUpdate,
  Confirm,
  CustomRoutes,
  Layout,
  LinkBase,
  ListGuesser,
  LocalesMenuButton,
  Login,
  LoginForm,
  LoginWithEmail,
  Logout,
  memoryStore,
  Menu,
  Notification,
  RecordContextProvider,
  Resource,
  TestMemoryRouter,
  Title,
  TitlePortal,
  ToggleThemeButton,
  useDelete,
  useLocale,
  useNotify,
  useRecordContext,
  UserMenu,
  useSidebarState,
  useUserMenu,
  type AuthProvider,
  type LayoutProps,
} from "..";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const db = () => ({ posts: [{ id: 1, title: "Hello" }] });

function auth(signedIn = true, overrides: Partial<AuthProvider> = {}): AuthProvider {
  return {
    login: async () => undefined,
    logout: async () => undefined,
    checkAuth: async () => {
      if (!signedIn) throw new Error("unauthenticated");
    },
    checkError: async () => undefined,
    getIdentity: async () => ({ id: "u1", fullName: "관리자" }),
    ...overrides,
  };
}

it("Admin 문서 예제: Resource의 list 화면을 첫 화면으로 그린다", async () => {
  // simpleRestProvider 대신 메모리 dataProvider를 준다. theme은 필수다.
  const PostList = () => <p>PostList page</p>;
  const App = () => (
    <Admin
      dataProvider={memoryDataProvider(db())}
      i18nProvider={createI18nProvider()}
      store={memoryStore()}
      theme={testTheme}
    >
      <Resource name="posts" list={PostList} />
    </Admin>
  );
  render(
    <TestMemoryRouter>
      <App />
    </TestMemoryRouter>,
  );

  expect(await screen.findByText("PostList page")).toBeTruthy();
});

it("AppBar 문서 예제: 기본 툴바와 사이드바 토글을 그린다", () => {
  // color·position은 MUI AppBar props라 받지 않는다.
  const MyAppBar = () => <AppBar />;
  renderAdmin(<MyAppBar />);

  expect(screen.getByRole("button", { name: "라이트·다크 모드 전환" })).toBeTruthy();
  // 제목 자리(TitlePortal)는 AppBar가 아니라 Layout 본문 머리에 있다.
  expect(screen.getByRole("button", { name: /메뉴/ })).toBeTruthy();
  expect(document.getElementById("react-admin-title")).toBeNull();
});

it("Confirm 문서 예제: 확인하면 useDelete로 레코드를 지운다", async () => {
  const BulkResetViewsButton = () => {
    const record = useRecordContext();
    const [open, setOpen] = useState(false);
    const [remove, { isPending }] = useDelete("posts", { id: record && record.id });
    const handleClick = () => setOpen(true);
    const handleDialogClose = () => setOpen(false);
    const handleConfirm = () => {
      remove();
      setOpen(false);
    };
    return (
      <>
        <Button label="Delete" onClick={handleClick} />
        <Confirm
          isOpen={open}
          loading={isPending}
          title={`Delete post #${record && record.id}`}
          content="Are you sure you want to delete this item?"
          onConfirm={handleConfirm}
          onClose={handleDialogClose}
        />
      </>
    );
  };
  const dataProvider = memoryDataProvider(db());
  const remove = vi.spyOn(dataProvider, "delete");
  renderAdmin(
    <RecordContextProvider value={{ id: 1 }}>
      <BulkResetViewsButton />
    </RecordContextProvider>,
    { dataProvider },
  );
  const user = userEvent.setup();

  await user.click(screen.getByRole("button", { name: "Delete" }));
  expect(await screen.findByText("Delete post #1")).toBeTruthy();
  expect(screen.getByText("Are you sure you want to delete this item?")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "확인", hidden: true }));

  await waitFor(() =>
    expect(remove).toHaveBeenCalledWith("posts", expect.objectContaining({ id: 1 })),
  );
});

it("Layout 문서 예제: appBar로 바꾼 앱 바 안에 화면을 그린다", async () => {
  const MyAppBar = () => (
    <AppBar>
      <p>My custom app bar</p>
    </AppBar>
  );
  const MyLayout = ({ children }: LayoutProps) => <Layout appBar={MyAppBar}>{children}</Layout>;
  renderAdminApp(<Resource name="posts" list={() => <p>PostList page</p>} />, {
    layout: MyLayout,
  });

  expect(await screen.findByText("PostList page")).toBeTruthy();
  expect(screen.getByText("My custom app bar")).toBeTruthy();
});

it("LocalesMenuButton 문서 예제: English를 고르면 버튼 문구가 바뀐다", async () => {
  // MUI AppBar·Toolbar 대신 둘을 바로 그린다.
  const MyAppBar = () => (
    <>
      <TitlePortal />
      <LocalesMenuButton />
    </>
  );
  renderAdmin(<MyAppBar />);
  const user = userEvent.setup();

  await user.click(screen.getByRole("button", { name: "한국어" }));
  await user.click(await screen.findByRole("menuitemradio", { name: "English" }));

  expect(await screen.findByRole("button", { name: "English" })).toBeTruthy();
});

const MyLogin = () => (
  <Login>
    <LoginForm />
    <p>
      <LinkBase to="/forgot-password">Forgot password?</LinkBase>
    </p>
  </Login>
);

// 예제의 ...는 인증이 필요한 화면이다. 빈 화면은 인증을 확인하지 않아 requireAuth를 켠다.
it("Login 문서 예제: loginPage를 LoginWithEmail로 바꾸면 이메일 칸으로 로그인한다", async () => {
  renderAdminApp(<Resource name="posts" list={() => null} />, {
    authProvider: auth(false),
    loginPage: LoginWithEmail,
    requireAuth: true,
  });

  expect(await screen.findByRole("textbox", { name: /이메일/ })).toBeTruthy();
  expect(screen.getByRole("button", { name: "로그인" })).toBeTruthy();
});

it("LoginForm 문서 예제: 입력한 계정으로 authProvider.login을 부른다", async () => {
  const login = vi.fn(async () => undefined);
  renderAdminApp(<Resource name="posts" list={() => null} />, {
    authProvider: auth(false, { login }),
    loginPage: MyLogin,
    requireAuth: true,
  });
  const user = userEvent.setup();

  await user.type(await screen.findByLabelText(/이메일/), "admin@example.com");
  await user.type(screen.getByLabelText(/비밀번호/, { selector: "input" }), "secret");
  await user.click(screen.getByRole("button", { name: "로그인" }));

  await waitFor(() =>
    expect(login).toHaveBeenCalledWith(
      expect.objectContaining({ username: "admin@example.com", password: "secret" }), // betterleaks:allow 사유: 테스트용 가짜 비밀번호
    ),
  );
});

// MUI MenuItem 대신 Astryx DropdownMenuItem을 쓴다. 링크는 href로 준다.
const SettingsMenuItem = () => {
  const userMenuContext = useUserMenu();
  if (!userMenuContext) {
    throw new Error("<SettingsMenuItem> should be used inside a <UserMenu>");
  }
  const { onClose } = userMenuContext;
  return <DropdownMenuItem label="Customize" href="/settings" onClick={onClose} />;
};

const MyAppBar = () => (
  <AppBar
    userMenu={
      <UserMenu>
        <SettingsMenuItem />
        <Logout />
      </UserMenu>
    }
  />
);

it("Logout 문서 예제: 사용자 메뉴의 로그아웃이 authProvider.logout을 부른다", async () => {
  const logout = vi.fn(async () => undefined);
  renderAdmin(<MyAppBar />, { authProvider: auth(true, { logout }) });
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "프로필" }));
  await user.click(await screen.findByRole("menuitem", { name: "로그아웃" }));

  await waitFor(() => expect(logout).toHaveBeenCalled());
});

it("UserMenu 문서 예제: 사용자 메뉴에 설정 항목과 로그아웃을 함께 보인다", async () => {
  renderAdmin(<MyAppBar />, { authProvider: auth() });

  await userEvent.setup().click(await screen.findByRole("button", { name: "프로필" }));

  const settings = await screen.findByRole("menuitem", { name: "Customize" });
  expect(settings.getAttribute("href")).toBe("/settings");
  expect(await screen.findByRole("menuitem", { name: "로그아웃" })).toBeTruthy();
});

it("Menu 문서 예제: 리소스 항목과 사용자 항목을 링크로 보인다", async () => {
  // MUI 아이콘(LabelIcon)은 뺐다.
  const MyMenu = () => (
    <Menu>
      <Menu.DashboardItem />
      <Menu.ResourceItem name="posts" />
      <Menu.ResourceItem name="comments" />
      <Menu.ResourceItem name="users" />
      <Menu.Item to="/custom-route" primaryText="Miscellaneous" />
    </Menu>
  );
  const MyLayout = ({ children }: LayoutProps) => <Layout menu={MyMenu}>{children}</Layout>;
  renderAdminApp(
    <>
      <Resource name="posts" list={() => <p>PostList page</p>} />
      <Resource name="comments" list={() => null} />
      <Resource name="users" list={() => null} />
    </>,
    { layout: MyLayout },
  );

  await screen.findByText("PostList page");
  const hrefs = () => screen.getAllByRole("link").map((link) => link.getAttribute("href"));
  await waitFor(() =>
    expect(hrefs()).toEqual(expect.arrayContaining(["/", "/posts", "/comments", "/users"])),
  );
  expect(screen.getByRole("link", { name: "Miscellaneous" }).getAttribute("href")).toBe(
    "/custom-route",
  );
});

// Astryx는 숨길 때 행을 접고 transitionend 뒤에 지운다. jsdom은 전환이 없어 그 이벤트를 직접 쏜다.
function finishToastTransitions() {
  for (const row of document.querySelectorAll("[data-toast-id]")) {
    const event = new Event("transitionend", { bubbles: true });
    Object.defineProperty(event, "propertyName", { value: "grid-template-rows" });
    fireEvent(row, event);
  }
}

it("Notification 문서 예제: autoHideDuration 5000이면 5초가 지나야 알림이 사라진다", async () => {
  // 문서 예제는 번역 키가 아닌 문구를 알림으로 보낸다. ra처럼 translate를 지나 polyglot이 경고한다.
  ignoreConsole("error", "Missing translation for key");
  const MyNotification = () => <Notification autoHideDuration={5000} />;
  const Trigger = () => {
    const notify = useNotify();
    return <button onClick={() => notify("Saved!")}>notify</button>;
  };
  vi.useFakeTimers();
  // jsdom 문서는 포커스가 없어 Astryx가 자동 숨김 타이머를 멈춘다.
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  renderAdmin(
    <>
      <Trigger />
      <MyNotification />
    </>,
  );
  fireEvent.click(screen.getByRole("button", { name: "notify" }));
  await act(async () => {});
  expect(screen.queryAllByText("Saved!").length).toBeGreaterThan(0);

  // 기본값(4000ms)이면 이 시점에 사라진다.
  await act(() => vi.advanceTimersByTimeAsync(4999));
  act(finishToastTransitions);
  expect(screen.queryAllByText("Saved!").length).toBeGreaterThan(0);

  await act(() => vi.advanceTimersByTimeAsync(2));
  act(finishToastTransitions);
  expect(screen.queryAllByText("Saved!")).toHaveLength(0);
});

it("Sidebar 문서 예제: sidebar로 바꾼 사이드바 안에 메뉴를 그린다", async () => {
  // MUI Drawer·SidebarClasses 대신 nav를 쓰고 열림 상태만 따른다.
  const MySidebar = ({ children }: { children?: ReactNode }) => {
    const [open] = useSidebarState();
    useLocale(); // force redraw on locale change
    return open ? <nav aria-label="my sidebar">{children}</nav> : null;
  };
  const MyLayout = ({ children }: LayoutProps) => <Layout sidebar={MySidebar}>{children}</Layout>;
  renderAdminApp(<Resource name="posts" list={() => <p>PostList page</p>} />, {
    layout: MyLayout,
  });

  const nav = await screen.findByRole("navigation", { name: "my sidebar" });
  await waitFor(() => expect(nav.querySelector('a[href="/posts"]')).toBeTruthy());
});

it("Title 문서 예제: 사용자 화면의 제목을 앱 바에 그린다", async () => {
  const CustomPage = () => (
    <>
      <Title title="My Custom Page" />
      <p>Content</p>
    </>
  );
  renderAdminApp(
    <CustomRoutes>
      <Route path="/custom" element={<CustomPage />} />
    </CustomRoutes>,
    { path: "/custom" },
  );

  expect(await screen.findByText("Content")).toBeTruthy();
  await waitFor(() =>
    expect(document.getElementById("react-admin-title")?.textContent).toBe("My Custom Page"),
  );
});

it("TitlePortal 문서 예제: 앱 바의 제목 자리와 설정 버튼을 함께 보인다", async () => {
  // MUI IconButton 대신 기본 button을 쓴다.
  const SettingsButton = () => <button aria-label="Settings">settings</button>;
  const MyAppBar = () => (
    <AppBar>
      <TitlePortal />
      <SettingsButton />
    </AppBar>
  );
  const MyLayout = ({ children }: LayoutProps) => <Layout appBar={MyAppBar}>{children}</Layout>;
  renderAdminApp(<Resource name="posts" list={() => <Title title="Posts page" />} />, {
    layout: MyLayout,
  });

  expect(await screen.findByRole("button", { name: "Settings" })).toBeTruthy();
  await waitFor(() =>
    expect(document.getElementById("react-admin-title")?.textContent).toBe("Posts page"),
  );
});

it("ToggleThemeButton 문서 예제: toolbar를 테마 전환 버튼 하나로 바꾼다", () => {
  const MyAppBar = () => <AppBar toolbar={<ToggleThemeButton />} />;
  renderAdmin(<MyAppBar />);

  expect(screen.getByRole("button", { name: "라이트·다크 모드 전환" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "한국어" })).toBeNull();
});

it("CheckForApplicationUpdate 문서 예제: 레이아웃에 두면 production이 아닐 때는 확인하지 않는다", async () => {
  const fetch = vi.spyOn(globalThis, "fetch");
  const MyLayout = ({ children }: { children: ReactNode }) => (
    <Layout>
      {children}
      <CheckForApplicationUpdate />
    </Layout>
  );
  renderAdminApp(<Resource name="posts" list={ListGuesser} />, {
    layout: MyLayout,
    dataProvider: memoryDataProvider({ posts: [{ id: 1, title: "Hello" }] }),
  });

  expect(await screen.findByText("Hello")).toBeTruthy();
  expect(fetch).not.toHaveBeenCalled();
});

it("DashboardMenuItem 문서 예제: Menu.DashboardItem이 대시보드로 가는 항목을 그린다", async () => {
  // Menu.md#menudashboarditem. 예제의 ...는 리소스 항목으로 채웠다.
  const MyMenu = () => (
    <Menu>
      <Menu.DashboardItem />
      <Menu.ResourceItems />
    </Menu>
  );
  const MyLayout = ({ children }: LayoutProps) => <Layout menu={MyMenu}>{children}</Layout>;
  renderAdminApp(<Resource name="posts" list={() => <p>PostList page</p>} />, {
    layout: MyLayout,
    dashboard: () => <p>Dashboard page</p>,
  });

  expect(await screen.findByText("Dashboard page")).toBeTruthy();
  const item = await screen.findByRole("link", { name: "대시보드" });
  expect(item.getAttribute("href")).toBe("/");
  await userEvent.setup().click(await screen.findByRole("link", { name: "글" }));
  expect(await screen.findByText("PostList page")).toBeTruthy();
});
