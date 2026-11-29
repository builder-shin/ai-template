// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createI18nProvider, testTheme } from "../../../scripts/test/admin-render";
import {
  Admin,
  AdminContext,
  EditButton,
  memoryStore,
  Resource,
  TestMemoryRouter,
  testDataProvider,
} from "..";
import { withRaIcons } from "./icons";

afterEach(cleanup);

it("인증되지 않으면 Login을 보여 주고 로그인하면 첫 리소스 목록으로 간다", async () => {
  let signedIn = false;
  const authProvider = {
    login: vi.fn(async () => {
      signedIn = true;
    }),
    logout: vi.fn(async () => {
      signedIn = false;
    }),
    checkAuth: vi.fn(async () => {
      if (!signedIn) throw new Error("errors.auth.unauthenticated");
    }),
    checkError: async () => undefined,
    getIdentity: async () => ({ id: "u1", fullName: "관리자" }),
    canAccess: async () => true,
  };
  render(
    <TestMemoryRouter initialEntries={["/"]}>
      <Admin
        authProvider={authProvider}
        dataProvider={testDataProvider()}
        i18nProvider={createI18nProvider()}
        theme={testTheme}
        store={memoryStore()}
      >
        <Resource name="posts" list={() => <p>글 목록 화면</p>} />
      </Admin>
    </TestMemoryRouter>,
  );
  const user = userEvent.setup();

  await user.type(await screen.findByLabelText(/이메일/), "admin@example.com");
  await user.type(screen.getByLabelText(/비밀번호/, { selector: "input" }), "secret");
  await user.click(screen.getByRole("button", { name: "로그인" }));

  expect(await screen.findByText("글 목록 화면")).toBeTruthy();
  expect(authProvider.login).toHaveBeenCalledWith({
    username: "admin@example.com",
    password: "secret", // betterleaks:allow 사유: 테스트용 가짜 비밀번호
  });
});

it("withRaIcons는 테마에 ra 아이콘을 더하고 테마의 같은 키를 남긴다", () => {
  const own = <svg data-own />;
  const themed = withRaIcons({ ...testTheme, icons: { ...testTheme.icons, "ra:edit": own } });
  expect(themed.icons?.["ra:edit"]).toBe(own);
  expect(themed.icons?.["ra:create"]).toBeTruthy();
  expect(themed.name).toBe(testTheme.name);
});

it("withRaIcons는 함수 항목이 있는 테마의 __icons에도 ra 아이콘을 더하고 테마 항목을 남긴다", () => {
  const own = () => <svg data-own-fn />;
  const themed = withRaIcons({ ...testTheme, __icons: { "ra:edit": own } });
  expect(themed.__icons?.["ra:edit"]).toBe(own);
  expect(themed.__icons?.["ra:create"]).toBeTruthy();
  expect(themed.icons?.["ra:create"]).toBeTruthy();
});

it.each([
  ["icons", { icons: { ...testTheme.icons, "ra:edit": <svg data-own /> } }],
  ["__icons의 함수 항목", { __icons: { "ra:edit": () => <svg data-own /> } }],
])("테마 %s의 ra:edit이 EditButton에 그려진다", (_name, override) => {
  render(
    <TestMemoryRouter>
      <AdminContext
        dataProvider={testDataProvider()}
        i18nProvider={createI18nProvider()}
        theme={{ ...testTheme, ...override }}
        store={memoryStore()}
      >
        <EditButton resource="posts" record={{ id: 1 }} />
      </AdminContext>
    </TestMemoryRouter>,
  );
  const link = screen.getByRole("link");
  expect(link.querySelector("svg[data-own]")).toBeTruthy();
  expect(link.querySelector("svg.lucide-pencil")).toBeNull();
});
