// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAdmin } from "../../../scripts/test/admin-render";
import { HttpError, LoginForm, Notification } from "..";

afterEach(cleanup);

it("이메일 라벨로 username을 받아 login에 넘기고 실패 메시지를 알림으로 보여 준다", async () => {
  const authProvider = {
    login: vi.fn(async () => {
      throw new Error("auth.noAdminAccess");
    }),
    logout: async () => undefined,
    checkAuth: async () => undefined,
    checkError: async () => undefined,
  };
  renderAdmin(
    <>
      <LoginForm />
      <Notification />
    </>,
    { authProvider },
  );
  const user = userEvent.setup();

  await user.type(screen.getByLabelText(/이메일/), "user@example.com");
  await user.type(screen.getByLabelText(/비밀번호/, { selector: "input" }), "secret");
  await user.click(screen.getByRole("button", { name: "로그인" }));

  expect(authProvider.login).toHaveBeenCalledWith({
    username: "user@example.com",
    password: "secret", // betterleaks:allow 사유: 테스트용 가짜 비밀번호
  });
  // 토스트 본문과 Astryx 낭독 영역에 같은 문구가 있다.
  expect(await screen.findAllByText("관리 권한이 없는 계정입니다.")).not.toHaveLength(0);
});

it("기본 비밀번호 칸은 react-admin처럼 보이기 전환이 있는 PasswordInput이다", async () => {
  renderAdmin(<LoginForm />);
  const password = screen.getByLabelText(/비밀번호/, { selector: "input" });
  expect(password.getAttribute("type")).toBe("password");
  expect(password.getAttribute("autocomplete")).toBe("current-password");
  await userEvent.setup().click(screen.getByRole("button", { name: "비밀번호 보이기" }));
  expect(password.getAttribute("type")).toBe("text");
});

it("로그인 요청이 네트워크 오류면 원시 키를 번역한 문구를 알림으로 보인다", async () => {
  // authProvider는 번역기가 없어 fetch TypeError를 HttpError("ra.notification.http_error", 0)로 던진다(D23).
  const authProvider = {
    login: vi.fn(async () => {
      throw new HttpError("ra.notification.http_error", 0);
    }),
    logout: async () => undefined,
    checkAuth: async () => undefined,
    checkError: async () => undefined,
  };
  renderAdmin(
    <>
      <LoginForm />
      <Notification />
    </>,
    { authProvider },
  );
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/이메일/), "user@example.com");
  await user.type(screen.getByLabelText(/비밀번호/, { selector: "input" }), "secret");
  await user.click(screen.getByRole("button", { name: "로그인" }));
  expect(await screen.findAllByText("서버 통신 오류")).not.toHaveLength(0);
  expect(screen.queryByText("ra.notification.http_error")).toBeNull();
});
