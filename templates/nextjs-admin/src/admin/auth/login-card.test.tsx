// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderAdminApp } from "../../../scripts/test/admin-render";
import { Login, Resource } from "..";

afterEach(cleanup);

it("login card shows app title and description", async () => {
  renderAdminApp(<Resource name="posts" list={() => <p />} />, {
    title: "app.title",
    loginPage: Login,
    authProvider: {
      login: async () => undefined,
      logout: async () => undefined,
      checkAuth: async () => {
        throw new Error("no");
      },
      checkError: async () => undefined,
    },
    path: "/login",
  });
  const heading = await screen.findByRole("heading", { level: 1 });
  expect(heading.textContent).toBe("관리");
  expect(screen.getByText("관리자 계정으로 로그인하세요")).toBeTruthy();
  expect(heading.parentElement!.querySelector("svg")).toBeTruthy();
});
