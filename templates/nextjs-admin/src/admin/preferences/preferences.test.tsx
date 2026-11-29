// @vitest-environment jsdom
import { Text } from "@astryxdesign/core/Text";
import { afterEach, expect, it } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  memoryDataProvider,
  renderAdmin,
  renderAdminApp,
} from "../../../scripts/test/admin-render";
import {
  AppBar,
  Button,
  Configurable,
  Inspector,
  InspectorButton,
  Layout,
  memoryStore,
  RecordContextProvider,
  Resource,
  ResourceContextProvider,
  SimpleFormConfigurable,
  SimpleListConfigurable,
  TextInput,
  Title,
  TitlePortal,
  usePreference,
  type LayoutProps,
} from "..";

afterEach(cleanup);

const TextBlockEditor = () => {
  const [color, setColor] = usePreference("color", "흰색");
  return <Button label={`${color}에서 검정으로`} onClick={() => setColor("검정")} />;
};

const TextBlock = () => {
  const [color] = usePreference("color", "흰색");
  return <Text>글자 색 {color}</Text>;
};

const drawer = () => screen.getByRole("dialog", { name: "검사기", hidden: true });

it("InspectorButton을 누르면 편집 모드가 되고 Configurable에 편집 버튼이 생긴다", async () => {
  renderAdmin(
    <>
      <InspectorButton />
      <Configurable editor={<TextBlockEditor />} preferenceKey="textBlock">
        <TextBlock />
      </Configurable>
      <Inspector />
    </>,
  );
  const user = userEvent.setup();
  expect(screen.getByText("글자 색 흰색")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /^사용자 지정/ })).toBeNull();

  await user.click(screen.getByRole("button", { name: "이 페이지 설정" }));

  // 직접 쓴 Configurable은 영역 이름이 없어 preferenceKey로 가른다.
  expect(await screen.findByRole("button", { name: "사용자 지정 (textBlock)" })).toBeTruthy();
  expect(within(drawer()).getByText("설정할 앱 UI 요소 위에 마우스를 올리세요")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: /^사용자 지정/ }));
  // 편집기는 Configurable의 preference 키 문맥에서 그린다.
  await user.click(
    within(drawer()).getByRole("button", { name: "흰색에서 검정으로", hidden: true }),
  );
  expect(await screen.findByText("글자 색 검정")).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "이 페이지 설정" }));
  await waitFor(() => expect(screen.queryByRole("button", { name: /^사용자 지정/ })).toBeNull());
});

it("Inspector를 닫으면 편집 모드가 꺼진다", async () => {
  renderAdmin(
    <>
      <InspectorButton />
      <Configurable editor={<TextBlockEditor />} preferenceKey="textBlock">
        <TextBlock />
      </Configurable>
      <Inspector />
    </>,
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "이 페이지 설정" }));
  await screen.findByRole("button", { name: /^사용자 지정/ });

  await user.click(within(drawer()).getByRole("button", { name: "닫기", hidden: true }));

  await waitFor(() => expect(screen.queryByRole("button", { name: /^사용자 지정/ })).toBeNull());
});

const post = { id: 1, title: "첫 글", author: "Alice" };
const posts = [post];

function renderForm(store = memoryStore()) {
  renderAdmin(
    <ResourceContextProvider value="posts">
      <RecordContextProvider value={post}>
        <InspectorButton />
        <SimpleFormConfigurable>
          <TextInput source="title" />
          <TextInput source="author" />
        </SimpleFormConfigurable>
        <Inspector />
      </RecordContextProvider>
    </ResourceContextProvider>,
    { store },
  );
  return { store, user: userEvent.setup() };
}

async function openEditor(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "이 페이지 설정" }));
  await user.click(await screen.findByRole("button", { name: /^사용자 지정/ }));
}

it("SimpleFormConfigurable에서 입력을 끄면 폼에서 사라지고 store에 남는다", async () => {
  const { store, user } = renderForm();
  expect(await screen.findByRole("textbox", { name: "Author" })).toBeTruthy();
  await openEditor(user);

  const author = await within(drawer()).findByRole("checkbox", { name: "Author", hidden: true });
  await user.click(author);

  await waitFor(() => expect(screen.queryByRole("textbox", { name: "Author" })).toBeNull());
  expect(screen.getByRole("textbox", { name: "제목" })).toBeTruthy();
  expect(store.getItem("preferences.posts.simpleForm.inputs")).toEqual(["0"]);
  expect(within(drawer()).getByRole("heading", { name: "폼", hidden: true })).toBeTruthy();

  // 지우기는 이 편집기의 preference를 모두 지워 기본으로 돌린다.
  await user.click(within(drawer()).getByRole("button", { name: "제거", hidden: true }));
  expect(await screen.findByRole("textbox", { name: "Author" })).toBeTruthy();
});

it("FieldsSelector의 위·아래 버튼과 끌기 손잡이 키보드로 입력 순서를 바꾼다(G7, Drawer 안)", async () => {
  const { store, user } = renderForm();
  await openEditor(user);
  const inDrawer = within(drawer());
  await inDrawer.findByRole("checkbox", { name: "Author", hidden: true });
  const labels = () =>
    screen
      .queryAllByRole("textbox")
      .filter((box) => !drawer().contains(box))
      .map((box) => box.getAttribute("name"));
  expect(labels()).toEqual(["title", "author"]);

  await user.click(inDrawer.getByRole("button", { name: "아래로 이동 (제목)", hidden: true }));
  await waitFor(() => expect(labels()).toEqual(["author", "title"]));
  expect(store.getItem("preferences.posts.simpleForm.inputs")).toEqual(["1", "0"]);

  await user.click(inDrawer.getByRole("button", { name: "위로 이동 (제목)", hidden: true }));
  await waitFor(() => expect(labels()).toEqual(["title", "author"]));
  await user.click(inDrawer.getByRole("button", { name: "아래로 이동 (제목)", hidden: true }));
  await waitFor(() => expect(labels()).toEqual(["author", "title"]));

  const [handle] = inDrawer.getAllByRole("button", { name: /순서 바꾸기/, hidden: true });
  await user.click(handle!);
  await user.keyboard("{ArrowDown}{Escape}");
  await waitFor(() => expect(labels()).toEqual(["title", "author"]));

  await user.click(inDrawer.getByRole("button", { name: "모두 숨기기", hidden: true }));
  await waitFor(() => expect(labels()).toEqual([]));
  await user.click(inDrawer.getByRole("button", { name: "모두 보이기", hidden: true }));
  await waitFor(() => expect(labels()).toEqual(["title", "author"]));
});

it("SimpleListConfigurable의 편집기로 바꾼 primaryText가 목록에 보인다", async () => {
  const store = memoryStore();
  renderAdmin(
    <ResourceContextProvider value="posts">
      <InspectorButton />
      <SimpleListConfigurable data={posts} primaryText={(record) => record.title} />
      <Inspector />
    </ResourceContextProvider>,
    { store },
  );
  const user = userEvent.setup();
  expect(await screen.findByText("첫 글")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "이 페이지 설정" }));
  await user.click(await screen.findByRole("button", { name: "사용자 지정 (글 목록)" }));

  const primary = await within(drawer()).findByRole("textbox", { name: "주 텍스트", hidden: true });
  await user.type(primary, "%{{author}의 글{Enter}");

  expect(await screen.findByText("Alice의 글")).toBeTruthy();
  expect(store.getItem("preferences.posts.SimpleList.primaryText")).toBe("%{author}의 글");
});

const MyAppBar = () => (
  <AppBar>
    <TitlePortal />
    <InspectorButton />
  </AppBar>
);
const MyLayout = ({ children }: LayoutProps) => <Layout appBar={MyAppBar}>{children}</Layout>;
const title = () => document.getElementById("react-admin-title")?.textContent;

it("PageTitleEditor로 바꾼 제목이 앱 바 제목에 보인다", async () => {
  const store = memoryStore();
  renderAdminApp(<Resource name="posts" list={() => <Title title="글 목록" />} />, {
    layout: MyLayout,
    path: "/posts",
    store,
    dataProvider: memoryDataProvider({ posts }),
  });
  const user = userEvent.setup();
  await waitFor(() => expect(title()).toBe("글 목록"));

  await openEditor(user);
  const input = await within(drawer()).findByRole("textbox", { name: "title", hidden: true });
  await user.type(input, "내 글{Enter}");

  await waitFor(() => expect(title()).toContain("내 글"));
  expect(store.getItem("preferences./posts.title")).toBe("내 글");
});

it("Title의 preferenceKey={false}는 편집 모드에서도 편집 버튼이 없다", async () => {
  renderAdminApp(
    <Resource name="posts" list={() => <Title title="글 목록" preferenceKey={false} />} />,
    { layout: MyLayout, path: "/posts" },
  );
  const user = userEvent.setup();
  await waitFor(() => expect(title()).toBe("글 목록"));

  await user.click(screen.getByRole("button", { name: "이 페이지 설정" }));
  await screen.findByRole("dialog", { name: "검사기", hidden: true });
  expect(screen.queryByRole("button", { name: /^사용자 지정/ })).toBeNull();
});
