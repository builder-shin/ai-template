// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderAdmin } from "../../../scripts/test/admin-render";
import { Error as ErrorPage } from "..";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

function setup() {
  renderAdmin(
    <ErrorPage
      error={new Error("boom detail")}
      errorInfo={{ componentStack: "at BrokenList" }}
      resetErrorBoundary={() => undefined}
    />,
  );
}

it("운영 모드에서는 번역한 제목만 보이고 오류 내용과 스택은 숨긴다", () => {
  vi.stubEnv("NODE_ENV", "production");
  setup();

  expect(screen.getByRole("heading", { name: "문제가 발생했습니다" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "뒤로" })).toBeTruthy();
  expect(screen.queryByText("boom detail")).toBeNull();
  expect(screen.queryByText("at BrokenList")).toBeNull();
});

it("개발 모드에서는 오류 내용과 컴포넌트 스택을 보인다", () => {
  vi.stubEnv("NODE_ENV", "development");
  setup();

  expect(screen.getByText("boom detail")).toBeTruthy();
  expect(screen.getByText("at BrokenList")).toBeTruthy();
});
