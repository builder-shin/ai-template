// @vitest-environment jsdom
// 필드·입력 부품의 react-admin 5.15.7 문서 첫 Usage 예제다(D4).
import { afterEach, expect, it } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  memoryDataProvider,
  renderAdmin,
  renderAdminApp,
} from "../../../scripts/test/admin-render";
import { VStack } from "@astryxdesign/core/Stack";
import {
  BooleanField,
  ChipField,
  DataTable,
  DateField,
  Edit,
  EmailField,
  FileField,
  Form,
  FunctionField,
  ImageField,
  List,
  NumberField,
  RecordContextProvider,
  RecordField,
  ReferenceField,
  required,
  Resource,
  RichTextField,
  SearchInput,
  SelectField,
  SelectInput,
  Show,
  SimpleForm,
  SimpleShowLayout,
  TextArrayField,
  TextField,
  TextInput,
  UrlField,
  useRecordContext,
  WrapperField,
  type RaRecord,
} from "..";

afterEach(cleanup);

const db = () => ({
  posts: [
    {
      id: 1,
      title: "Hello",
      teaser: "First teaser",
      category: "tech",
      user_id: 1,
      published_at: "2026-01-02T00:00:00Z",
    },
    {
      id: 2,
      title: "World",
      teaser: "Second teaser",
      category: "people",
      user_id: 1,
      published_at: "2026-02-03T00:00:00Z",
    },
  ],
  users: [{ id: 1, name: "Alice" }],
});

it("DateField 문서 예제: 발행일을 현재 로케일 날짜로 보인다", async () => {
  const PostList = () => (
    <List>
      <DataTable>
        <DataTable.Col source="id" />
        <DataTable.Col source="title" />
        <DataTable.Col source="published_at">
          <DateField source="published_at" />
        </DataTable.Col>
      </DataTable>
    </List>
  );
  renderAdminApp(<Resource name="posts" list={PostList} />, {
    dataProvider: memoryDataProvider(db()),
    path: "/posts",
  });

  const date = new Date("2026-01-02T00:00:00Z").toLocaleDateString("ko-KR");
  expect(await screen.findByText(date)).toBeTruthy();
});

it("ReferenceField 문서 예제: 작성자 이름을 사용자 수정 링크로 보인다", async () => {
  const PostShow = () => (
    <Show>
      <SimpleShowLayout>
        <TextField source="id" />
        <TextField source="title" />
        <DateField source="published_at" />
        <ReferenceField source="user_id" reference="users" label="Author" />
      </SimpleShowLayout>
    </Show>
  );
  renderAdminApp(
    <>
      <Resource name="posts" show={PostShow} />
      <Resource name="users" edit={() => null} recordRepresentation="name" />
    </>,
    { dataProvider: memoryDataProvider(db()), path: "/posts/1/show" },
  );

  const link = await screen.findByRole("link", { name: "Alice" });
  expect(link.getAttribute("href")).toBe("/users/1");
  expect(screen.getByText("Author")).toBeTruthy();
});

it("SelectField 문서 예제: 값에 맞는 선택지 이름을 보인다", () => {
  renderAdmin(
    <RecordContextProvider value={{ id: 1, gender: "F" }}>
      <SelectField
        source="gender"
        choices={[
          { id: "M", name: "Male" },
          { id: "F", name: "Female" },
        ]}
      />
    </RecordContextProvider>,
  );

  expect(screen.getByText("Female")).toBeTruthy();
  expect(screen.queryByText("Male")).toBeNull();
});

it("TextField 문서 예제: 제목과 요약을 보인다", async () => {
  const PostShow = () => (
    <Show>
      <SimpleShowLayout>
        <TextField source="title" />
        <TextField source="teaser" />
      </SimpleShowLayout>
    </Show>
  );
  renderAdminApp(<Resource name="posts" show={PostShow} />, {
    dataProvider: memoryDataProvider(db()),
    path: "/posts/1/show",
  });

  expect(await screen.findByText("First teaser")).toBeTruthy();
  expect(screen.getAllByText("Hello").length).toBeGreaterThan(0);
});

it("SearchInput 문서 예제: 검색어를 입력하면 맞는 글만 남는다", async () => {
  const choices = [
    { id: "tech", name: "Tech" },
    { id: "people", name: "People" },
  ];
  const postFilters = [
    <SearchInput key="q" source="q" alwaysOn />,
    <TextInput key="title" label="Title" source="title" defaultValue="Hello, World!" />,
    <SelectInput key="category" source="category" choices={choices} />,
  ];
  const PostList = () => (
    <List filters={postFilters}>
      <DataTable>
        <DataTable.Col source="title" />
      </DataTable>
    </List>
  );
  renderAdminApp(<Resource name="posts" list={PostList} />, {
    dataProvider: memoryDataProvider(db()),
    path: "/posts",
  });
  expect(await screen.findByText("Hello")).toBeTruthy();

  await userEvent.setup().type(screen.getByRole("searchbox"), "Wor");

  await waitFor(() => expect(screen.queryByText("Hello")).toBeNull(), { timeout: 3000 });
  expect(screen.getByText("World")).toBeTruthy();
});

it("SelectInput 문서 예제: 선택지 세 개를 보인다", async () => {
  renderAdmin(
    <Form>
      <SelectInput
        source="category"
        choices={[
          { id: "tech", name: "Tech" },
          { id: "lifestyle", name: "Lifestyle" },
          { id: "people", name: "People" },
        ]}
      />
    </Form>,
  );

  await userEvent.setup().click(screen.getByRole("combobox", { name: /Category/ }));

  for (const name of ["Tech", "Lifestyle", "People"]) {
    expect(await screen.findByRole("option", { name, hidden: true })).toBeTruthy();
  }
});

it("TextInput 문서 예제: 레코드 값을 채우고 필수 제목을 비우면 오류를 보인다", async () => {
  // 문서의 PostTitle은 정의가 없어 레코드 제목을 보이는 컴포넌트로 둔다.
  const PostTitle = () => {
    const record = useRecordContext();
    return <>{`Post ${record?.title ?? ""}`}</>;
  };
  const PostEdit = () => (
    <Edit title={<PostTitle />}>
      <SimpleForm>
        <TextInput source="title" validate={[required()]} />
        <TextInput source="teaser" validate={[required()]} defaultValue="Lorem Ipsum" multiline />
      </SimpleForm>
    </Edit>
  );
  renderAdminApp(<Resource name="posts" edit={PostEdit} />, {
    dataProvider: memoryDataProvider(db()),
    path: "/posts/1",
  });
  const user = userEvent.setup();

  const title = await screen.findByDisplayValue("Hello");
  expect(screen.getByDisplayValue("First teaser").tagName).toBe("TEXTAREA");
  await waitFor(() =>
    expect(document.getElementById("react-admin-title")?.textContent).toBe("Post Hello"),
  );
  await user.clear(title);
  await user.click(screen.getByRole("button", { name: "저장" }));

  expect(await screen.findByText("필수 항목")).toBeTruthy();
});

const inRecord = (record: RaRecord, ui: React.ReactNode) =>
  renderAdmin(<RecordContextProvider value={record}>{ui}</RecordContextProvider>);

it("BooleanField 문서 예제: 참 값을 번역 라벨이 붙은 아이콘으로 보인다", () => {
  inRecord({ id: 1, commentable: true }, <BooleanField source="commentable" />);
  expect(screen.getByRole("img", { name: "예" })).toBeTruthy();
});

it("ChipField 문서 예제: 분류를 칩으로 보인다", () => {
  inRecord({ id: 1, category: "tech" }, <ChipField source="category" />);
  expect(screen.getByText("tech")).toBeTruthy();
});

it("EmailField 문서 예제: 메일 주소를 mailto 링크로 보인다", () => {
  inRecord({ id: 1, personal_email: "ann@b.test" }, <EmailField source="personal_email" />);
  expect(screen.getByRole("link", { name: "ann@b.test" }).getAttribute("href")).toBe(
    "mailto:ann@b.test",
  );
});

it("FileField 문서 예제: 파일 제목을 파일 링크로 보인다", () => {
  inRecord(
    { id: 123, url: "doc.pdf", title: "Presentation" },
    <FileField source="url" title="title" />,
  );
  const link = screen.getByRole("link", { name: "Presentation" });
  expect(link.getAttribute("href")).toBe("doc.pdf");
  expect(link.getAttribute("title")).toBe("Presentation");
});

it("FunctionField 문서 예제: 이름과 성을 합쳐 보인다", async () => {
  // Datagrid는 Task 17이 만든다. 같은 자리의 DataTable 열로 쓴다.
  const UserList = () => (
    <List>
      <DataTable>
        <DataTable.Col source="last_name">
          <FunctionField
            source="last_name"
            render={(record) => `${record.first_name} ${record.last_name}`}
          />
        </DataTable.Col>
      </DataTable>
    </List>
  );
  renderAdminApp(<Resource name="users" list={UserList} />, {
    dataProvider: memoryDataProvider({ users: [{ id: 1, first_name: "Ann", last_name: "Lee" }] }),
    path: "/users",
  });
  expect(await screen.findByText("Ann Lee")).toBeTruthy();
});

it("ImageField 문서 예제: 이미지를 제목을 대체 글자로 보인다", () => {
  inRecord({ id: 123, url: "cat.png", title: "meow" }, <ImageField source="url" title="title" />);
  expect(screen.getByRole("img", { name: "meow" }).getAttribute("src")).toBe("cat.png");
});

it("NumberField 문서 예제: 조회 수를 현재 로케일로 서식한다", () => {
  inRecord({ id: 1234, views: 2108 }, <NumberField source="views" />);
  expect(screen.getByText("2,108")).toBeTruthy();
});

it("RecordField 문서 예제: 제목 라벨과 값을 보인다", async () => {
  // MUI Stack 대신 Astryx VStack이다.
  const BookShow = () => (
    <Show>
      <VStack>
        <RecordField source="title" />
      </VStack>
    </Show>
  );
  renderAdminApp(<Resource name="books" show={BookShow} />, {
    dataProvider: memoryDataProvider({ books: [{ id: 1, title: "War and Peace" }] }),
    path: "/books/1/show",
  });
  expect(await screen.findByText("War and Peace")).toBeTruthy();
  expect(screen.getByText("Title")).toBeTruthy();
});

it("RichTextField 문서 예제: 본문 HTML을 서식째 보인다", () => {
  inRecord({ id: 1, body: "<p>Hi <em>there</em></p>" }, <RichTextField source="body" />);
  expect(screen.getByText("there").tagName).toBe("EM");
});

it("TextArrayField 문서 예제: 장르마다 칩을 보인다", async () => {
  const book = {
    id: 1,
    title: "War and Peace",
    genres: ["Fiction", "Historical Fiction", "Classic Literature", "Russian Literature"],
  };
  const BookShow = () => (
    <Show>
      <SimpleShowLayout>
        <TextField source="title" />
        <TextArrayField source="genres" />
      </SimpleShowLayout>
    </Show>
  );
  renderAdminApp(<Resource name="books" show={BookShow} />, {
    dataProvider: memoryDataProvider({ books: [book] }),
    path: "/books/1/show",
  });
  for (const genre of book.genres) expect(await screen.findByText(genre)).toBeTruthy();
});

it("UrlField 문서 예제: 주소를 링크로 보인다", () => {
  inRecord({ id: 1, site_url: "https://b.test/" }, <UrlField source="site_url" />);
  expect(screen.getByRole("link", { name: "https://b.test/" }).getAttribute("href")).toBe(
    "https://b.test/",
  );
});

it("WrapperField 문서 예제: 라벨 하나 아래에 이름과 성을 함께 보인다", async () => {
  // Datagrid는 Task 17이 만든다. 자식 label을 읽는 SimpleShowLayout으로 확인한다.
  const BookShow = () => (
    <Show>
      <SimpleShowLayout>
        <TextField source="title" />
        <WrapperField label="author" sortBy="author.last_name">
          <TextField source="author_first_name" />
          <TextField source="author_last_name" />
        </WrapperField>
      </SimpleShowLayout>
    </Show>
  );
  renderAdminApp(<Resource name="books" show={BookShow} />, {
    dataProvider: memoryDataProvider({
      books: [{ id: 1, title: "Dune", author_first_name: "Frank", author_last_name: "Herbert" }],
    }),
    path: "/books/1/show",
  });
  expect(await screen.findByText("author")).toBeTruthy();
  expect(screen.getByText("Frank")).toBeTruthy();
  expect(screen.getByText("Herbert")).toBeTruthy();
});
