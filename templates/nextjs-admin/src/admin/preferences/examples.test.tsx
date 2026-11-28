// @vitest-environment jsdom
// 환경설정 편집기의 react-admin 5.15.7 문서 예제다(D4). Configurable.md의 `<InspectorButton>` 절이다.
import { afterEach, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAdminApp } from "../../../scripts/test/admin-render";
import { AppBar, InspectorButton, Layout, Resource, TitlePortal, type LayoutProps } from "..";

afterEach(cleanup);

it("InspectorButton 문서 예제: 앱 바의 버튼으로 설정 모드와 검사기를 연다", async () => {
  const MyAppBar = () => (
    <AppBar>
      <TitlePortal />
      <InspectorButton />
    </AppBar>
  );
  const MyLayout = ({ children }: LayoutProps) => <Layout appBar={MyAppBar}>{children}</Layout>;
  renderAdminApp(<Resource name="posts" list={() => <p>PostList page</p>} />, {
    layout: MyLayout,
  });
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "이 페이지 설정" }));

  expect(await screen.findByRole("dialog", { name: "검사기", hidden: true })).toBeTruthy();
  expect(screen.getByText("설정할 앱 UI 요소 위에 마우스를 올리세요")).toBeTruthy();
});
