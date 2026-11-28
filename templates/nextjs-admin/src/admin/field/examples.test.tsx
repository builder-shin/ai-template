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
import {
  DataTable,
  DateField,
  Edit,
  Form,
  List,
  RecordContextProvider,
  ReferenceField,
  required,
  Resource,
  SearchInput,
  SelectField,
  SelectInput,
  Show,
  SimpleForm,
  SimpleShowLayout,
  TextField,
  TextInput,
  useRecordContext,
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
