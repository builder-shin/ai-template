// @vitest-environment jsdom
import { Text } from "@astryxdesign/core/Text";
import { afterEach, expect, it } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import {
  memoryDataProvider,
  renderAdmin,
  renderAdminApp,
} from "../../../scripts/test/admin-render";
import {
  AppBar,
  Button,
  Configurable,
  Edit,
  Inspector,
  InspectorButton,
  Layout,
  memoryStore,
  RecordContextProvider,
  Resource,
  ResourceContextProvider,
  SimpleForm,
  SimpleFormConfigurable,
  TextInput,
  TitlePortal,
  type LayoutProps,
} from "..";

afterEach(cleanup);

const drawer = () => screen.getByRole("dialog", { name: "검사기", hidden: true });
const toggleMode = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: "이 페이지 설정" }));

it("편집 모드를 켜고 꺼도 SimpleFormConfigurable에 입력하던 값이 남는다", async () => {
  const post = { id: 1, title: "첫 글" };
  renderAdmin(
    <ResourceContextProvider value="posts">
      <RecordContextProvider value={post}>
        <InspectorButton />
        <SimpleFormConfigurable>
          <TextInput source="title" />
        </SimpleFormConfigurable>
        <Inspector />
      </RecordContextProvider>
    </ResourceContextProvider>,
  );
  const user = userEvent.setup();
  const input = await screen.findByRole("textbox", { name: "제목" });
  await user.type(input, " 고침");

  await toggleMode(user);
  await screen.findByRole("button", { name: "사용자 지정" });
  expect(screen.getByRole("textbox", { name: "제목" })).toBe(input);
  expect((input as HTMLInputElement).value).toBe("첫 글 고침");

  await toggleMode(user);
  await waitFor(() => expect(screen.queryByRole("button", { name: "사용자 지정" })).toBeNull());
  expect((screen.getByRole("textbox", { name: "제목" }) as HTMLInputElement).value).toBe(
    "첫 글 고침",
  );
});

it("Esc로 검사기를 닫으면 편집 모드가 꺼진다", async () => {
  renderAdmin(
    <>
      <InspectorButton />
      <Configurable editor={<Text>편집기</Text>} preferenceKey="block">
        <Text>내용</Text>
      </Configurable>
      <Inspector />
    </>,
  );
  const user = userEvent.setup();
  await toggleMode(user);
  await user.click(await screen.findByRole("button", { name: "사용자 지정" }));
  await user.click(within(drawer()).getByText("편집기"));

  await user.keyboard("{Escape}");

  await waitFor(() => expect(screen.queryByRole("button", { name: "사용자 지정" })).toBeNull());
});

it("편집기가 열린 Configurable이 사라지면 검사기는 기본 내용으로 돌아간다", async () => {
  function Page() {
    const [shown, setShown] = useState(true);
    return (
      <>
        <InspectorButton />
        <Button label="감추기" onClick={() => setShown(false)} />
        {shown ? (
          <Configurable editor={<Text>편집기</Text>} preferenceKey="block">
            <Text>내용</Text>
          </Configurable>
        ) : null}
        <Inspector />
      </>
    );
  }
  renderAdmin(<Page />);
  const user = userEvent.setup();
  await toggleMode(user);
  await user.click(await screen.findByRole("button", { name: "사용자 지정" }));
  expect(within(drawer()).getByText("편집기")).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "감추기" }));

  expect(
    await within(drawer()).findByText("설정할 앱 UI 요소 위에 마우스를 올리세요"),
  ).toBeTruthy();
  expect(within(drawer()).queryByText("편집기")).toBeNull();
});

const MyAppBar = () => (
  <AppBar>
    <TitlePortal />
    <InspectorButton />
  </AppBar>
);
const MyLayout = ({ children }: LayoutProps) => <Layout appBar={MyAppBar}>{children}</Layout>;
const title = () => document.getElementById("react-admin-title")?.textContent;
const PostEdit = () => (
  <Edit>
    <SimpleForm>
      <TextInput source="title" />
    </SimpleForm>
  </Edit>
);

it("편집 화면에서 바꾼 제목은 posts.edit.title에 남아 다른 레코드의 편집 화면에도 보인다", async () => {
  const store = memoryStore();
  const dataProvider = memoryDataProvider({
    posts: [
      { id: 1, title: "첫 글" },
      { id: 2, title: "둘째 글" },
    ],
  });
  const NextLayout = ({ children }: LayoutProps) => (
    <MyLayout>
      {children}
      <Button label="둘째 글로" to="/posts/2" />
    </MyLayout>
  );
  renderAdminApp(<Resource name="posts" edit={PostEdit} />, {
    layout: NextLayout,
    path: "/posts/1",
    store,
    dataProvider,
  });
  const user = userEvent.setup();
  await screen.findByDisplayValue("첫 글");
  await toggleMode(user);
  const [titleButton] = await screen.findAllByRole("button", { name: "사용자 지정" });
  await user.click(titleButton!);
  const input = await within(drawer()).findByRole("textbox", { name: "title", hidden: true });
  await user.type(input, "글 고치기{Enter}");
  await waitFor(() => expect(title()).toContain("글 고치기"));
  expect(store.getItem("preferences.posts.edit.title")).toBe("글 고치기");

  await toggleMode(user);
  await user.click(screen.getByRole("link", { name: "둘째 글로" }));
  await screen.findByDisplayValue("둘째 글");
  await waitFor(() => expect(title()).toBe("글 고치기"));
});
