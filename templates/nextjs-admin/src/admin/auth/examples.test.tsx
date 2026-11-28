// @vitest-environment jsdom
// 인증 부품의 react-admin 5.15.7 문서 예제다(D4).
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createI18nProvider,
  memoryDataProvider,
  testTheme,
} from "../../../scripts/test/admin-render";
import {
  Admin,
  LoginWithEmail,
  memoryStore,
  Resource,
  TestMemoryRouter,
  type AuthProvider,
} from "..";
import { render } from "@testing-library/react";

afterEach(cleanup);

it("LoginWithEmail 문서 예제: loginPage의 이메일 칸으로 authProvider.login을 부른다", async () => {
  // Authentication.md#customizing-the-login-component. ...는 인증이 필요한 화면이다.
  const authProvider: AuthProvider = {
    login: vi.fn(async () => undefined),
    logout: async () => undefined,
    checkAuth: async () => {
      throw new Error("unauthenticated");
    },
    checkError: async () => undefined,
  };
  const App = () => (
    <Admin
      loginPage={LoginWithEmail}
      authProvider={authProvider}
      dataProvider={memoryDataProvider({})}
      i18nProvider={createI18nProvider()}
      store={memoryStore()}
      theme={testTheme}
      requireAuth
    >
      <Resource name="posts" list={() => null} />
    </Admin>
  );
  render(
    <TestMemoryRouter>
      <App />
    </TestMemoryRouter>,
  );
  const user = userEvent.setup();

  await user.type(await screen.findByRole("textbox", { name: /이메일/ }), "admin@example.com");
  await user.type(screen.getByLabelText(/비밀번호/, { selector: "input" }), "secret");
  await user.click(screen.getByRole("button", { name: "로그인" }));

  await waitFor(() =>
    expect(authProvider.login).toHaveBeenCalledWith({
      email: "admin@example.com",
      password: "secret", // betterleaks:allow 사유: 테스트용 가짜 비밀번호
    }),
  );
});
