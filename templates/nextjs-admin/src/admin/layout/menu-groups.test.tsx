// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import {
  createI18nProvider,
  memoryDataProvider,
  renderAdmin,
  renderAdminApp,
} from "../../../scripts/test/admin-render";
import { DataTable, List, Menu, Resource, Sidebar, Title, type AuthProvider } from "..";

afterEach(cleanup);

const list = () => null;
const resources = (
  <>
    <Resource name="a" list={list} options={{ group: "x" }} />
    <Resource name="b" list={list} />
    <Resource name="c" list={list} options={{ group: "y" }} />
    <Resource name="d" list={list} options={{ group: "x" }} />
  </>
);
const messages = {
  "menu.groups.x": "그룹X",
  "menu.groups.y": "그룹Y",
  "resources.a.name": "항목a",
  "resources.b.name": "항목b",
  "resources.c.name": "항목c",
  "resources.d.name": "항목d",
};
const i18nProvider = () => {
  const base = createI18nProvider();
  return {
    ...base,
    translate: (key: string, options?: object) =>
      (messages as Record<string, string>)[key] ?? base.translate(key, options),
  };
};
const auth = (canAccess?: AuthProvider["canAccess"]): AuthProvider => ({
  login: async () => undefined,
  logout: async () => undefined,
  checkAuth: async () => undefined,
  checkError: async () => undefined,
  getIdentity: async () => ({ id: 1, fullName: "홍길동", email: "hong@example.com" }),
  ...(canAccess ? { canAccess } : {}),
});

const order = (...labels: string[]) => {
  const text = document.body.textContent ?? "";
  const positions = labels.map((label) => text.indexOf(label));
  expect(
    positions.every((p) => p >= 0),
    labels.join(),
  ).toBe(true);
  expect([...positions].sort((x, y) => x - y)).toEqual(positions);
};

it("groups resources by options.group in first-appearance order", async () => {
  renderAdminApp(resources, { i18nProvider: i18nProvider() });
  await screen.findByText("그룹Y");
  order("항목b", "그룹X", "항목a", "항목d", "그룹Y", "항목c");
});

it("hides a group whose items are all inaccessible", async () => {
  renderAdminApp(resources, {
    i18nProvider: i18nProvider(),
    authProvider: auth(async ({ resource }) => resource !== "c"),
  });
  await screen.findByText("그룹X");
  expect(screen.queryByText("그룹Y")).toBeNull();
});

it("custom Menu children render unchanged", async () => {
  renderAdmin(
    <Sidebar>
      <Menu>
        <Menu.Item to="/x" primaryText="X" />
      </Menu>
    </Sidebar>,
  );
  expect(await screen.findByText("X")).toBeTruthy();
  expect(screen.queryByText("그룹X")).toBeNull();
});

it("sidebar shows app title, subtitle and user card", async () => {
  renderAdminApp(<Resource name="posts" list={() => <Title title="app.title" />} />, {
    path: "/posts",
    authProvider: auth(),
  });
  expect(await screen.findByText("관리자 콘솔")).toBeTruthy();
  expect(screen.getAllByText("관리").length).toBeGreaterThan(0);
  const [card] = await screen.findAllByText("hong@example.com");
  await userEvent.setup().click(card as HTMLElement);
  expect(await screen.findByRole("menuitem", { name: "로그아웃" })).toBeTruthy();
});

it("a menu item prerendered in a hidden Activity does not hold the list in auth loading", async () => {
  // AppShell은 좁은 화면에서 닫힌 서랍 메뉴를 숨긴 Activity로 미리 그린다. 그 안의 질의는 시작하지 않는다.
  const PostList = () => (
    <>
      <Activity mode="hidden">
        <Menu.ResourceItem name="posts" />
      </Activity>
      <List>
        <DataTable>
          <DataTable.Col source="title" />
        </DataTable>
      </List>
    </>
  );
  renderAdminApp(<Resource name="posts" list={PostList} />, {
    path: "/posts",
    layout: ({ children }) => children,
    authProvider: auth(async () => true),
    dataProvider: memoryDataProvider({ posts: [{ id: 1, title: "첫 글" }] }),
  });
  expect(await screen.findByText("첫 글")).toBeTruthy();
});
