// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAdmin } from "../../../scripts/test/admin-render";
import { AuthCallback, LoginWithEmail, type AuthProvider } from "..";

afterEach(cleanup);

const authProvider = (overrides: Partial<AuthProvider> = {}): AuthProvider => ({
  login: vi.fn(async () => undefined),
  logout: async () => undefined,
  checkAuth: async () => {
    throw new Error("unauthenticated");
  },
  checkError: async () => undefined,
  ...overrides,
});

it("LoginWithEmail은 email로 login을 부른다", async () => {
  const provider = authProvider();
  renderAdmin(<LoginWithEmail />, { authProvider: provider });
  const user = userEvent.setup();

  await user.type(screen.getByRole("textbox", { name: /이메일/ }), "admin@example.com");
  await user.type(screen.getByLabelText(/비밀번호/, { selector: "input" }), "secret");
  await user.click(screen.getByRole("button", { name: "로그인" }));

  await waitFor(() =>
    expect(provider.login).toHaveBeenCalledWith(
      { email: "admin@example.com", password: "secret" }, // betterleaks:allow 사유: 테스트용 가짜 비밀번호
    ),
  );
});

it("AuthCallback이 실패하면 AuthError를 보인다", async () => {
  const provider = authProvider({
    handleCallback: async () => {
      throw new Error("콜백 실패");
    },
  });
  renderAdmin(<AuthCallback />, { authProvider: provider });

  expect(await screen.findByText("콜백 실패")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "문제가 발생했습니다" })).toBeTruthy();
  expect(screen.getByRole("link", { name: /로그인/ }).getAttribute("href")).toBe("/login");
});
