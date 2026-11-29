// @vitest-environment jsdom
// 상세·폼·버튼 부품의 react-admin 5.15.7 문서 첫 Usage 예제다(D4).
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import {
  memoryDataProvider,
  renderAdminApp,
  ignoreConsole,
} from "../../../scripts/test/admin-render";
import {
  BulkDeleteButton,
  BulkExportButton,
  Create,
  CreateButton,
  DataTable,
  DateField,
  DateInput,
  DeleteButton,
  Edit,
  EditButton,
  Labeled,
  List,
  ListButton,
  NumberField,
  NumberInput,
  ReferenceManyField,
  required,
  Resource,
  RichTextField,
  RichTextInput,
  SaveButton,
  Show,
  ShowButton,
  SimpleForm,
  SimpleShowLayout,
  TextField,
  TextInput,
  Toolbar,
  TopToolbar,
  useNotify,
  useRedirect,
  type DataProvider,
  type RaRecord,
} from "..";

afterEach(cleanup);

const db = () => ({
  posts: [
    {
      id: 1,
      title: "Hello",
      teaser: "First teaser",
      body: "<p>First <b>body</b></p>",
      nb_views: 1234,
      published_at: "2026-01-02T00:00:00Z",
    },
    {
      id: 2,
      title: "World",
      teaser: "Second teaser",
      body: "<p>Second body</p>",
      nb_views: 5678,
      published_at: "2026-02-03T00:00:00Z",
    },
  ],
  comments: [
    { id: 1, body: "Nice post", author: { name: "Ann" }, post_id: 1, created_at: "2026-01-03" },
  ],
  books: [{ id: 1, title: "Dune" }],
});

interface Pages {
  list?: () => ReactNode;
  create?: () => ReactNode;
  edit?: () => ReactNode;
  show?: () => ReactNode;
}

const page = (text: string) =>
  function Page() {
    return <p>{text}</p>;
  };

/** 리소스 하나를 화면 예제와 나머지 자리 화면으로 그린다. */
function renderResource(
  name: string,
  pages: Pages,
  path: string,
  dataProvider: DataProvider = memoryDataProvider(db()),
) {
  renderAdminApp(
    <Resource
      name={name}
      list={pages.list ?? page(`${name} list`)}
      create={pages.create ?? page(`${name} create`)}
      edit={pages.edit ?? page(`${name} edit`)}
      show={pages.show ?? page(`${name} show`)}
    />,
    { dataProvider, path },
  );
  return { dataProvider, user: userEvent.setup() };
}

it("BulkDeleteButton 문서 예제: 고른 행을 지우면 목록에서 사라진다", async () => {
  const PostBulkActionButtons = () => (
    <>
      <BulkExportButton />
      <BulkDeleteButton />
    </>
  );
  const PostList = () => (
    <List>
      <DataTable bulkActionButtons={<PostBulkActionButtons />}>
        <DataTable.Col source="title" />
      </DataTable>
    </List>
  );
  const { user } = renderResource("posts", { list: PostList }, "/posts");

  const [first] = await screen.findAllByRole("checkbox", { name: "이 행 선택" });
  await user.click(first!);
  expect(await screen.findByText("1개 선택됨")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "삭제" }));

  await waitFor(() => expect(screen.queryByText("Hello")).toBeNull());
  expect(screen.getByText("World")).toBeTruthy();
});

it("Create 문서 예제: 필수 제목과 요약을 넣어 저장하면 create를 부른다", async () => {
  const PostCreate = () => (
    <Create>
      <SimpleForm>
        <TextInput source="title" validate={[required()]} />
        <TextInput source="teaser" multiline={true} label="Short description" />
        <RichTextInput source="body" />
        <DateInput label="Publication date" source="published_at" defaultValue={new Date()} />
      </SimpleForm>
    </Create>
  );
  const { dataProvider, user } = renderResource("posts", { create: PostCreate }, "/posts/create");
  const create = vi.spyOn(dataProvider, "create");

  await user.type(await screen.findByRole("textbox", { name: /제목/ }), "New");
  await user.type(screen.getByRole("textbox", { name: "Short description" }), "Short");
  const body = screen.getByRole("textbox", { name: "본문" });
  expect(body.getAttribute("contenteditable")).toBe("true");
  await user.click(screen.getByRole("button", { name: "저장" }));

  expect(await screen.findByText("posts edit")).toBeTruthy();
  expect(create).toHaveBeenCalledWith(
    "posts",
    expect.objectContaining({
      data: { title: "New", teaser: "Short", body: "", published_at: expect.any(Date) },
    }),
  );
});

it("CreateButton 문서 예제: 목록 툴바에 만들기 링크를 둔다", async () => {
  const ListActions = () => (
    <TopToolbar>
      <CreateButton />
    </TopToolbar>
  );
  const CommentList = () => (
    <List actions={<ListActions />}>
      <DataTable>
        <DataTable.Col source="body" />
      </DataTable>
    </List>
  );
  renderResource("comments", { list: CommentList }, "/comments");

  expect(await screen.findByText("Nice post")).toBeTruthy();
  expect(screen.getByRole("link", { name: "만들기" }).getAttribute("href")).toBe(
    "/comments/create",
  );
});

it("DeleteButton 문서 예제: 누르면 레코드를 지우고 목록으로 간다", async () => {
  // DeleteButton은 레코드 문맥이 필요해 프래그먼트 대신 Show 안에 둔다.
  const CommentShow = () => (
    <Show>
      <TextField source="body" />
      <DeleteButton />
    </Show>
  );
  const { user } = renderResource("comments", { show: CommentShow }, "/comments/1/show");

  expect(await screen.findByText("Nice post")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "삭제" }));

  expect(await screen.findByText("comments list")).toBeTruthy();
});

it("Edit 문서 예제: 레코드 값을 폼에 채우고 id 입력은 끈다", async () => {
  const PostEdit = () => (
    <Edit>
      <SimpleForm>
        <TextInput disabled label="Id" source="id" />
        <TextInput source="title" validate={required()} />
        <TextInput multiline source="teaser" validate={required()} />
        <DateInput label="Publication date" source="published_at" />
        <ReferenceManyField label="Comments" reference="comments" target="post_id">
          <DataTable>
            <DataTable.Col source="body" />
            <DataTable.Col source="created_at" field={DateField} />
            <DataTable.Col>
              <EditButton />
            </DataTable.Col>
          </DataTable>
        </ReferenceManyField>
      </SimpleForm>
    </Edit>
  );
  renderResource("posts", { edit: PostEdit }, "/posts/1");

  expect(await screen.findByDisplayValue("Hello")).toBeTruthy();
  expect(screen.getByDisplayValue("First teaser")).toBeTruthy();
  expect(screen.getByRole("combobox", { name: /Publication date/ })).toBeTruthy();
  // Astryx TextInput은 native disabled 대신 aria-disabled와 readonly를 단다.
  expect(screen.getByRole("textbox", { name: "Id" }).getAttribute("aria-disabled")).toBe("true");
  expect(await screen.findByText("Nice post")).toBeTruthy();
  expect(screen.getByRole("link", { name: "수정" }).getAttribute("href")).toBe("/comments/1");
});

it("EditButton 문서 예제: 보기 화면 툴바에 수정 링크를 둔다", async () => {
  const ShowActions = () => (
    <TopToolbar>
      <EditButton />
    </TopToolbar>
  );
  const CommentShow = () => (
    <Show actions={<ShowActions />}>
      <TextField source="body" />
    </Show>
  );
  renderResource("comments", { show: CommentShow }, "/comments/1/show");

  expect(await screen.findByText("Nice post")).toBeTruthy();
  expect(screen.getByRole("link", { name: "수정" }).getAttribute("href")).toBe("/comments/1");
});

it("Labeled 문서 예제: 필드 위에 source 라벨을 붙인다", async () => {
  // MUI Card·Stack은 뺐다.
  const BookShow = () => (
    <Show>
      <Labeled>
        <TextField source="title" />
      </Labeled>
    </Show>
  );
  renderResource("books", { show: BookShow }, "/books/1/show");

  expect(await screen.findByText("Dune")).toBeTruthy();
  expect(screen.getByText("Title")).toBeTruthy();
});

it("ListButton 문서 예제: 보기 화면 툴바에 목록 링크를 둔다", async () => {
  const PostShowActions = () => (
    <TopToolbar>
      <ListButton />
    </TopToolbar>
  );
  const PostShow = () => (
    <Show actions={<PostShowActions />}>
      <TextField source="title" />
    </Show>
  );
  renderResource("posts", { show: PostShow }, "/posts/1/show");

  expect((await screen.findByRole("link", { name: "목록" })).getAttribute("href")).toBe("/posts");
});

it("SaveButton 문서 예제: mutationOptions의 onSuccess가 알림을 띄우고 목록으로 보낸다", async () => {
  // 문서 예제는 번역 키가 아닌 문구를 알림으로 보낸다. ra처럼 translate를 지나 polyglot이 경고한다.
  ignoreConsole("error", "Missing translation for key");
  const PostSaveButton = () => {
    const notify = useNotify();
    const redirect = useRedirect();
    const onSuccess = (data: RaRecord) => {
      notify(`Post "${data.title}" saved!`);
      redirect("/posts");
    };
    return <SaveButton type="button" mutationOptions={{ onSuccess }} />;
  };
  const PostEditToolbar = () => (
    <Toolbar>
      <PostSaveButton />
      <DeleteButton />
    </Toolbar>
  );
  const PostEdit = () => (
    <Edit>
      <SimpleForm toolbar={<PostEditToolbar />}>
        <TextInput source="title" />
      </SimpleForm>
    </Edit>
  );
  const { user } = renderResource("posts", { edit: PostEdit }, "/posts/1");

  await user.type(await screen.findByDisplayValue("Hello"), "!");
  await user.click(screen.getByRole("button", { name: "저장" }));

  expect(await screen.findByText("posts list")).toBeTruthy();
  // 토스트 영역은 jsdom이 열지 못하는 popover 안에 있다.
  expect((await screen.findAllByText('Post "Hello!" saved!')).length).toBeGreaterThan(0);
});

it("Show 문서 예제: 제목·요약·본문·발행일을 라벨과 함께 보인다", async () => {
  const PostShow = () => (
    <Show>
      <SimpleShowLayout>
        <TextField source="title" />
        <TextField source="teaser" />
        <RichTextField source="body" />
        <DateField label="Publication date" source="published_at" />
      </SimpleShowLayout>
    </Show>
  );
  renderResource("posts", { show: PostShow }, "/posts/1/show");

  expect(await screen.findByText("First teaser")).toBeTruthy();
  expect(screen.getByText("body").tagName).toBe("B");
  expect(screen.getByText("Publication date")).toBeTruthy();
  const date = new Date("2026-01-02T00:00:00Z").toLocaleDateString("ko-KR");
  expect(screen.getByText(date)).toBeTruthy();
});

it("ShowButton 문서 예제: 수정 화면 툴바에 보기 링크를 둔다", async () => {
  const EditActions = () => (
    <TopToolbar>
      <ShowButton />
    </TopToolbar>
  );
  const CommentEdit = () => (
    <Edit actions={<EditActions />}>
      <SimpleForm>
        <TextInput source="body" />
      </SimpleForm>
    </Edit>
  );
  renderResource("comments", { edit: CommentEdit }, "/comments/1");

  expect(await screen.findByDisplayValue("Nice post")).toBeTruthy();
  expect(screen.getByRole("link", { name: "보기" }).getAttribute("href")).toBe("/comments/1/show");
});

it("SimpleForm 문서 예제: 입력 아래에 저장 툴바를 둔다", async () => {
  const PostCreate = () => (
    <Create>
      <SimpleForm>
        <TextInput source="title" />
        <NumberInput source="nb_views" />
      </SimpleForm>
    </Create>
  );
  renderResource("posts", { create: PostCreate }, "/posts/create");

  expect(await screen.findByRole("textbox", { name: /제목/ })).toBeTruthy();
  expect(screen.getByRole("spinbutton", { name: /Nb views/ })).toBeTruthy();
  expect(screen.getByRole("toolbar").textContent).toContain("저장");
});

it("SimpleShowLayout 문서 예제: 필드마다 라벨과 값을 보인다", async () => {
  const PostShow = () => (
    <Show>
      <SimpleShowLayout>
        <TextField source="title" />
        <RichTextField source="body" />
        <NumberField source="nb_views" />
      </SimpleShowLayout>
    </Show>
  );
  renderResource("posts", { show: PostShow }, "/posts/2/show");

  expect(await screen.findByText("제목")).toBeTruthy();
  expect(screen.getAllByText("World").length).toBeGreaterThan(0);
  expect(screen.getByText("Second body")).toBeTruthy();
  expect(screen.getByText("Nb views")).toBeTruthy();
  expect(screen.getByText("5,678")).toBeTruthy();
});

it("Toolbar 문서 예제: label을 바꾼 SaveButton만 두고 중첩 source로 저장한다", async () => {
  const MyToolbar = () => (
    <Toolbar>
      <SaveButton label="Save" />
    </Toolbar>
  );
  const CommentCreate = () => (
    <Create>
      <SimpleForm toolbar={<MyToolbar />}>
        <TextInput source="author.name" />
        <DateInput source="created_at" />
        <TextInput source="body" />
      </SimpleForm>
    </Create>
  );
  const { dataProvider, user } = renderResource(
    "comments",
    { create: CommentCreate },
    "/comments/create",
  );
  const create = vi.spyOn(dataProvider, "create");

  await user.type(await screen.findByRole("textbox", { name: /Author/ }), "Bob");
  await user.type(screen.getByRole("combobox", { name: /Created at/ }), "2026-01-15");
  await user.tab();
  await user.type(screen.getByRole("textbox", { name: /Body/ }), "Hi");
  expect(screen.queryByRole("button", { name: "삭제" })).toBeNull();
  await user.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() =>
    expect(create).toHaveBeenCalledWith(
      "comments",
      expect.objectContaining({
        data: { author: { name: "Bob" }, created_at: "2026-01-15", body: "Hi" },
      }),
    ),
  );
});
