// @vitest-environment jsdom
// ra-core 부품의 react-admin 5.15.7 문서 첫 Usage 예제다(D4).
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route } from "react-router-dom";
import {
  memoryDataProvider,
  renderAdmin,
  renderAdminApp,
} from "../../../scripts/test/admin-render";
import {
  AutocompleteInput,
  Authenticated,
  CanAccess,
  Create,
  CustomRoutes,
  DataTable,
  Edit,
  EditBase,
  EditView,
  FilterList,
  FilterListItem,
  FilterListSection,
  FilterLiveForm,
  Form,
  FormDataConsumer,
  LinkBase,
  List,
  ListBase,
  ListToolbar,
  Pagination,
  RecordContextProvider,
  RecordRepresentation,
  RecordsIterator,
  ReferenceArrayField,
  ReferenceField,
  ReferenceInput,
  Resource,
  RichTextInput,
  SaveButton,
  SearchInput,
  SelectInput,
  Show,
  SimpleForm,
  SimpleShowLayout,
  TextInput,
  Title,
  Translate,
  useRecordContext,
  useUpdate,
  WithListContext,
  WithPermissions,
  WithRecord,
  type AuthProvider,
} from "..";

afterEach(cleanup);

const db = () => ({
  posts: [
    { id: 1, title: "Hello", author: "Alice", views: 10, published_at: "2026-01-02" },
    { id: 2, title: "World", author: "Bob", views: 20, published_at: "2026-02-03" },
  ],
  users: [{ id: 1, firstName: "Ada", lastName: "Lovelace", role: "admin" }],
  tags: [
    { id: 1, name: "tech" },
    { id: 2, name: "news" },
  ],
  orders: [{ id: 1, country: "UK", cities: null }],
});

function auth(overrides: Partial<AuthProvider> = {}): AuthProvider {
  return {
    login: async () => undefined,
    logout: async () => undefined,
    checkAuth: async () => undefined,
    checkError: async () => undefined,
    ...overrides,
  };
}

it("Authenticated 문서 예제: 로그인하지 않으면 checkAuth가 거절해 내용을 그리지 않는다", async () => {
  const checkAuth = vi.fn(async () => {
    // 메시지가 없으면 ra가 번역된 기본 문구(ra.auth.auth_check_error)로 알린다.
    throw new Error();
  });
  const Foo = () => <p>Foo content</p>;
  const Baz = () => <p>Baz content</p>;
  renderAdminApp(
    <CustomRoutes>
      <Route
        path="/foo"
        element={
          <Authenticated>
            <Foo />
          </Authenticated>
        }
      />
      <Route path="/anoonymous" element={<Baz />} />
    </CustomRoutes>,
    { authProvider: auth({ checkAuth }), path: "/foo" },
  );

  expect(await screen.findByRole("button", { name: "로그인" })).toBeTruthy();
  expect(checkAuth).toHaveBeenCalled();
  expect(screen.queryByText("Foo content")).toBeNull();
});

function renderUserEdit(canEditRole: boolean) {
  const UserEdit = () => (
    <Edit>
      <SimpleForm>
        <TextInput source="lastName" />
        <TextInput source="firstName" />
        <CanAccess action="edit" resource="users.role">
          <SelectInput source="role" choices={["admin", "user"]} />
        </CanAccess>
      </SimpleForm>
    </Edit>
  );
  const canAccess = vi.fn(
    async ({ resource }: { resource: string }) => canEditRole || resource !== "users.role",
  );
  renderAdminApp(<Resource name="users" edit={UserEdit} />, {
    authProvider: auth({ canAccess }),
    dataProvider: memoryDataProvider(db()),
    path: "/users/1",
  });
  return canAccess;
}

it("CanAccess 문서 예제: 권한이 있으면 역할 입력을 그린다", async () => {
  renderUserEdit(true);

  expect(await screen.findByDisplayValue("Lovelace")).toBeTruthy();
  expect(await screen.findByRole("combobox", { name: /역할/ })).toBeTruthy();
});

it("CanAccess 문서 예제: 권한이 없는 역할 입력은 그리지 않는다", async () => {
  const canAccess = renderUserEdit(false);

  expect(await screen.findByDisplayValue("Lovelace")).toBeTruthy();
  await waitFor(() =>
    expect(canAccess).toHaveBeenCalledWith(expect.objectContaining({ resource: "users.role" })),
  );
  // 허용 경우가 같은 시점에 입력을 그리므로, 여기서 없으면 거절 때문이다.
  expect(screen.queryByRole("combobox", { name: /역할/ })).toBeNull();
});

it("CustomRoutes 문서 예제: /settings 경로가 레이아웃 안에 Settings를 그린다", async () => {
  const Settings = () => <p>Settings page</p>;
  const Profile = () => <p>Profile page</p>;
  renderAdminApp(
    <>
      <Resource name="posts" list={() => <p>Posts</p>} />
      <Resource name="comments" list={() => <p>Comments</p>} />
      <CustomRoutes>
        <Route path="/settings" element={<Settings />} />
        <Route path="/profile" element={<Profile />} />
      </CustomRoutes>
    </>,
    { path: "/settings" },
  );

  expect(await screen.findByText("Settings page")).toBeTruthy();
  expect(screen.getByRole("button", { name: "라이트·다크 모드 전환" })).toBeTruthy();
});

it("FilterLiveForm 문서 예제: 사이드바의 제목 칸에 입력하면 목록을 바로 거른다", async () => {
  // MUI Card·아이콘만 뺐다(M2 Task 13이 FilterList·FilterListSection을 되돌렸다).
  const BookListAside = () => (
    <aside>
      <FilterList label="Century" icon={null}>
        <FilterListItem label="21st" value={{ year_gte: 2000, year_lte: undefined }} />
        <FilterListItem label="20th" value={{ year_gte: 1900, year_lte: 1999 }} />
        <FilterListItem label="19th" value={{ year_gte: 1800, year_lte: 1899 }} />
      </FilterList>
      <FilterListSection label="Title" icon={null}>
        <FilterLiveForm>
          <TextInput source="title" resettable helperText={false} />
        </FilterLiveForm>
      </FilterListSection>
      <FilterListSection label="Author" icon={null}>
        <FilterLiveForm>
          <ReferenceInput source="authorId" reference="authors">
            <AutocompleteInput helperText={false} />
          </ReferenceInput>
        </FilterLiveForm>
      </FilterListSection>
    </aside>
  );
  const BookList = () => (
    <List aside={<BookListAside />}>
      <DataTable>
        <DataTable.Col source="title" />
        <DataTable.Col label="Autor" source="authorId">
          <ReferenceField source="authorId" reference="authors" />
        </DataTable.Col>
        <DataTable.Col source="year" />
      </DataTable>
    </List>
  );
  renderAdminApp(
    <>
      <Resource name="books" list={BookList} />
      <Resource name="authors" recordRepresentation="name" />
    </>,
    {
      dataProvider: memoryDataProvider({
        books: [
          { id: 1, title: "Hello", authorId: 1, year: 2001 },
          { id: 2, title: "World", authorId: 1, year: 1950 },
        ],
        authors: [{ id: 1, name: "Alice" }],
      }),
      path: "/books",
    },
  );
  expect(await screen.findByText("World")).toBeTruthy();

  await userEvent.setup().type(screen.getByRole("textbox", { name: "Title" }), "Hel");

  await waitFor(() => expect(screen.queryByText("World")).toBeNull(), { timeout: 3000 });
  expect(screen.getByText("Hello")).toBeTruthy();
});

it("Form 문서 예제: 입력한 값을 SaveButton으로 create에 넘긴다", async () => {
  // MUI Grid는 뺐다.
  const PostCreate = () => (
    <Create>
      <Form>
        <TextInput source="title" />
        <TextInput source="author" />
        <RichTextInput source="body" />
        <SaveButton />
      </Form>
    </Create>
  );
  const dataProvider = memoryDataProvider(db());
  const create = vi.spyOn(dataProvider, "create");
  renderAdminApp(<Resource name="posts" create={PostCreate} edit={() => <p>edit page</p>} />, {
    dataProvider,
    path: "/posts/create",
  });
  const user = userEvent.setup();

  await user.type(await screen.findByRole("textbox", { name: /제목/ }), "New");
  await user.type(screen.getByRole("textbox", { name: /Author/ }), "Eve");
  const body = screen.getByRole("textbox", { name: "본문" });
  expect(body.getAttribute("contenteditable")).toBe("true");
  await user.click(screen.getByRole("button", { name: "저장" }));

  expect(await screen.findByText("edit page")).toBeTruthy();
  expect(create).toHaveBeenCalledWith(
    "posts",
    expect.objectContaining({ data: { title: "New", author: "Eve", body: "" } }),
  );
});

it("FormDataConsumer 문서 예제: 고른 나라의 도시만 선택지로 보인다", async () => {
  const countries = ["USA", "UK", "France"];
  const cities: Record<string, string[]> = {
    USA: ["New York", "Los Angeles", "Chicago", "Houston", "Phoenix"],
    UK: ["London", "Birmingham", "Glasgow", "Liverpool", "Bristol"],
    France: ["Paris", "Marseille", "Lyon", "Toulouse", "Nice"],
  };
  const toChoices = (items: string[]) => items.map((item) => ({ id: item, name: item }));
  const OrderEdit = () => (
    <Edit>
      <SimpleForm>
        <SelectInput source="country" choices={toChoices(countries)} />
        <FormDataConsumer<{ country: string }>>
          {({ formData, ...rest }) => (
            <SelectInput
              source="cities"
              choices={formData.country ? toChoices(cities[formData.country]!) : []}
              {...rest}
            />
          )}
        </FormDataConsumer>
      </SimpleForm>
    </Edit>
  );
  renderAdminApp(<Resource name="orders" edit={OrderEdit} />, {
    dataProvider: memoryDataProvider(db()),
    path: "/orders/1",
  });

  await userEvent.setup().click(await screen.findByRole("combobox", { name: /Cities/ }));

  expect(await screen.findByRole("option", { name: "London", hidden: true })).toBeTruthy();
  expect(screen.queryByRole("option", { name: "Paris", hidden: true })).toBeNull();
});

it("ListBase 문서 예제: 제목·툴바·표·쪽 나누기를 직접 조합한다", async () => {
  // ListToolbar의 filters는 입력 요소를 받는다. MUI Card는 뺐다.
  const PostList = () => (
    <ListBase>
      <Title title="Post List" />
      <ListToolbar filters={[<SearchInput key="q" source="q" alwaysOn />]} />
      <DataTable>
        <DataTable.Col source="title" />
        <DataTable.Col source="author" />
        <DataTable.Col source="published_at" />
      </DataTable>
      <Pagination />
    </ListBase>
  );
  renderAdminApp(<Resource name="posts" list={PostList} />, {
    dataProvider: memoryDataProvider(db()),
    path: "/posts",
  });

  expect(await screen.findByText("Alice")).toBeTruthy();
  expect(screen.getByText("Bob")).toBeTruthy();
  expect(screen.getByRole("searchbox")).toBeTruthy();
  expect(screen.getByText("1 / 1 페이지")).toBeTruthy();
  await waitFor(() =>
    expect(document.getElementById("react-admin-title")?.textContent).toBe("Post List"),
  );
});

it("RecordRepresentation 문서 예제: 이동 경로에 레코드 대표 문구를 보인다", async () => {
  // MUI Breadcrumbs·Link·Typography 대신 nav와 ra-core LinkBase를 쓴다.
  const PostBreadcrumbs = () => (
    <nav aria-label="breadcrumb">
      <LinkBase to="/">Home</LinkBase>
      <LinkBase to="/posts">Posts</LinkBase>
      <p>
        <RecordRepresentation />
      </p>
    </nav>
  );
  const PostEdit = () => (
    <EditBase>
      <PostBreadcrumbs />
      <EditView>
        <SimpleForm>
          <TextInput source="title" />
        </SimpleForm>
      </EditView>
    </EditBase>
  );
  renderAdminApp(<Resource name="posts" edit={PostEdit} recordRepresentation="author" />, {
    dataProvider: memoryDataProvider(db()),
    path: "/posts/1",
  });

  const nav = await screen.findByRole("navigation", { name: "breadcrumb" });
  await waitFor(() => expect(nav.textContent).toContain("Alice"));
  expect(screen.getByRole("link", { name: "Posts" }).getAttribute("href")).toBe("/posts");
});

it("RecordsIterator 문서 예제: 조회수 내림차순으로 글을 나열한다", async () => {
  const MostVisitedPosts = () => (
    <ListBase resource="posts" sort={{ field: "views", order: "DESC" }} perPage={20}>
      <ul>
        <RecordsIterator
          render={(record) => (
            <li>
              {record.title} - {record.views}
            </li>
          )}
        />
      </ul>
    </ListBase>
  );
  renderAdmin(<MostVisitedPosts />, { dataProvider: memoryDataProvider(db()) });

  await screen.findByText("World - 20");
  expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
    "World - 20",
    "Hello - 10",
  ]);
});

it("Resource 문서 예제: 리소스마다 목록·수정 경로가 생긴다", async () => {
  const page = (text: string) =>
    function Page() {
      return <p>{text}</p>;
    };
  renderAdminApp(
    <>
      <Resource
        name="posts"
        list={page("PostList")}
        create={page("PostCreate")}
        edit={page("PostEdit")}
        show={page("PostShow")}
      />
      <Resource name="users" list={page("UserList")} />
      <Resource
        name="comments"
        list={page("CommentList")}
        create={page("CommentCreate")}
        edit={page("CommentEdit")}
      />
    </>,
    { path: "/comments/1" },
  );

  expect(await screen.findByText("CommentEdit")).toBeTruthy();
  expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(
    expect.arrayContaining(["/posts", "/users", "/comments"]),
  );
});

it("Translate 문서 예제: 번역이 없으면 자식 문구를 보이고 누르면 update를 부른다", async () => {
  // 문서의 useRecord는 없는 훅이라 useRecordContext를 쓴다.
  const MarkAsUnreadButton = () => {
    const record = useRecordContext();
    const [update] = useUpdate();
    const handleClick = () => {
      update("messages", { id: record!.id, data: { isRead: false } });
    };
    return (
      <button onClick={handleClick}>
        <Translate i18nKey="my.messages.actions.mark_as_unread">Mark as Unread</Translate>
      </button>
    );
  };
  const dataProvider = memoryDataProvider({ messages: [{ id: 1, isRead: true }] });
  const update = vi.spyOn(dataProvider, "update");
  renderAdmin(
    <RecordContextProvider value={{ id: 1 }}>
      <MarkAsUnreadButton />
    </RecordContextProvider>,
    { dataProvider },
  );

  await userEvent.setup().click(screen.getByRole("button", { name: "Mark as Unread" }));

  await waitFor(() =>
    expect(update).toHaveBeenCalledWith(
      "messages",
      expect.objectContaining({ id: 1, data: { isRead: false } }),
    ),
  );
});

it("WithListContext 문서 예제: ReferenceArrayField의 태그 이름을 render로 그린다", async () => {
  // MUI Chip·Stack·Typography는 기본 요소다.
  const BookList = () => (
    <List>
      <DataTable>
        <DataTable.Col source="id" />
        <DataTable.Col source="title" />
        <DataTable.Col source="tag_ids" label="Tags">
          <ReferenceArrayField reference="tags" source="tag_ids">
            <WithListContext
              loading={<p>Loading tags...</p>}
              error={<p>Error while loading tags</p>}
              empty={<p>No associated tags</p>}
              render={({ data }) => (
                <ul>
                  {data?.map((tag) => (
                    <li key={tag.id}>{tag.name}</li>
                  ))}
                </ul>
              )}
            />
          </ReferenceArrayField>
        </DataTable.Col>
      </DataTable>
    </List>
  );
  const books = {
    ...db(),
    books: [
      { id: 1, title: "Dune", tag_ids: [1, 2] },
      { id: 2, title: "Emma", tag_ids: [] },
    ],
  };
  renderAdminApp(<Resource name="books" list={BookList} />, {
    dataProvider: memoryDataProvider(books),
    path: "/books",
  });

  expect(await screen.findByText("tech")).toBeTruthy();
  expect(screen.getByText("news")).toBeTruthy();
  expect(await screen.findByText("No associated tags")).toBeTruthy();
});

it("WithPermissions 문서 예제: getPermissions 결과를 component에 넘긴다", async () => {
  const Foo = ({ permissions, label }: { permissions?: string; label: string }) => (
    <p>{`${label}: ${permissions}`}</p>
  );
  const fooProps = { label: "Foo" };
  const getPermissions = vi.fn(async () => "admin");
  renderAdminApp(
    <CustomRoutes>
      <Route
        path="/foo"
        element={<WithPermissions authParams={{ foo: "bar" }} component={Foo} {...fooProps} />}
      />
    </CustomRoutes>,
    { authProvider: auth({ getPermissions }), path: "/foo" },
  );

  expect(await screen.findByText("Foo: admin")).toBeTruthy();
  expect(getPermissions).toHaveBeenCalledWith(expect.objectContaining({ foo: "bar" }));
});

it("WithRecord 문서 예제: 레코드의 저자를 render로 그린다", async () => {
  const BookShow = () => (
    <Show>
      <SimpleShowLayout>
        <WithRecord label="author" render={(record) => <span>{record.author}</span>} />
      </SimpleShowLayout>
    </Show>
  );
  renderAdminApp(<Resource name="posts" show={BookShow} />, {
    dataProvider: memoryDataProvider(db()),
    path: "/posts/2/show",
  });

  expect(await screen.findByText("Bob")).toBeTruthy();
});
