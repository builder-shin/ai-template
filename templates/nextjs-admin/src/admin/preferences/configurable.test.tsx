// @vitest-environment jsdom
import { Text } from "@astryxdesign/core/Text";
import { afterEach, expect, it, vi } from "vitest";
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
  Title,
  TitlePortal,
  type LayoutProps,
} from "..";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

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
  await screen.findByRole("button", { name: "사용자 지정 (글 폼)" });
  expect(screen.getByRole("textbox", { name: "제목" })).toBe(input);
  expect((input as HTMLInputElement).value).toBe("첫 글 고침");

  await toggleMode(user);
  await waitFor(() => expect(screen.queryByRole("button", { name: /^사용자 지정/ })).toBeNull());
  expect((screen.getByRole("textbox", { name: "제목" }) as HTMLInputElement).value).toBe(
    "첫 글 고침",
  );
});

// Configurable은 react-admin처럼 editor에 preferenceKey를 넘긴다. DOM에 펼치지 않는 컴포넌트여야 한다.
const TextEditor = (_: { preferenceKey?: string }) => <Text>편집기</Text>;

it("Esc로 검사기를 닫으면 편집 모드가 꺼진다", async () => {
  renderAdmin(
    <>
      <InspectorButton />
      <Configurable editor={<TextEditor />} preferenceKey="block">
        <Text>내용</Text>
      </Configurable>
      <Inspector />
    </>,
  );
  const user = userEvent.setup();
  await toggleMode(user);
  await user.click(await screen.findByRole("button", { name: /^사용자 지정/ }));
  await user.click(within(drawer()).getByText("편집기"));

  await user.keyboard("{Escape}");

  await waitFor(() => expect(screen.queryByRole("button", { name: /^사용자 지정/ })).toBeNull());
});

it("편집기가 열린 Configurable이 사라지면 검사기는 기본 내용으로 돌아간다", async () => {
  function Page() {
    const [shown, setShown] = useState(true);
    return (
      <>
        <InspectorButton />
        <Button label="감추기" onClick={() => setShown(false)} />
        {shown ? (
          <Configurable editor={<TextEditor />} preferenceKey="block">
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
  await user.click(await screen.findByRole("button", { name: /^사용자 지정/ }));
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
  // react-admin은 모든 영역이 같은 이름이다. 화면 읽기에서 영역을 가르도록 영역 이름을 붙인다.
  const titleButton = await screen.findByRole("button", { name: "사용자 지정 (제목)" });
  await user.click(titleButton);
  const input = await within(drawer()).findByRole("textbox", { name: "title", hidden: true });
  await user.type(input, "글 고치기{Enter}");
  await waitFor(() => expect(title()).toContain("글 고치기"));
  expect(store.getItem("preferences.posts.edit.title")).toBe("글 고치기");

  await toggleMode(user);
  await user.click(screen.getByRole("link", { name: "둘째 글로" }));
  await screen.findByDisplayValue("둘째 글");
  await waitFor(() => expect(title()).toBe("글 고치기"));
});

it("편집 모드 밖의 제목은 페이지 머리 h1의 인라인 내용이라 말줄임과 잘림 툴팁이 그대로다", async () => {
  // jsdom에는 배치가 없어 h6가 넘친 것처럼 잰다(Astryx useTruncation은 scrollWidth > offsetWidth를 본다).
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(200);
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
  renderAdminApp(<Resource name="posts" list={() => <Title title="아주 긴 글 목록 제목" />} />, {
    layout: MyLayout,
    path: "/posts",
  });
  const user = userEvent.setup();
  await waitFor(() => expect(title()).toBe("아주 긴 글 목록 제목"));
  const heading = document.getElementById("react-admin-title")!;
  expect(heading.tagName).toBe("H1");
  // 감싸는 블록이 없어 h1의 한 줄 말줄임이 제목 글자에 걸린다.
  expect(heading.querySelector("div")).toBeNull();
  expect(heading.children).toHaveLength(1);
  expect(heading.firstElementChild?.tagName).toBe("SPAN");

  await user.hover(heading);
  expect(
    (await screen.findAllByText("아주 긴 글 목록 제목")).some((el) =>
      el.closest('[role="tooltip"]'),
    ),
  ).toBe(true);

  // 편집 모드에서는 제목 앞에 편집 버튼이 붙고, 끄면 다시 제목만 남는다.
  await toggleMode(user);
  expect(await within(heading).findByRole("button", { name: /^사용자 지정/ })).toBeTruthy();
  expect(heading.querySelector("div")).toBeNull();
  await toggleMode(user);
  await waitFor(() => expect(heading.children).toHaveLength(1));
});
