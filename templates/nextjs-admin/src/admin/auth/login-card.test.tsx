// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderAdmin } from "../../../scripts/test/admin-render";
import { Login } from "..";

afterEach(cleanup);

it("login card shows app title and description", () => {
  renderAdmin(<Login />, { initialEntries: ["/login"] });
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBeTruthy();
  expect(screen.getByText("관리자 계정으로 로그인하세요")).toBeTruthy();
});
