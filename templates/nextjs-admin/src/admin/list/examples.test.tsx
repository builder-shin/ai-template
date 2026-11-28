// @vitest-environment jsdom
// 목록 부품의 react-admin 5.15.7 문서 첫 Usage 예제다(D4).
import { afterEach, expect, it } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { memoryDataProvider, renderAdminApp } from "../../../scripts/test/admin-render";
import {
  BooleanField,
  CreateButton,
  DataTable,
  DateField,
  EditButton,
  FilterButton,
  FilterForm,
  List,
  ListBase,
  Pagination,
  ReferenceField,
  Resource,
  SearchInput,
  TextInput,
  type RaRecord,
} from "..";

afterEach(cleanup);

const posts = (count = 2): RaRecord[] =>
  Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    title: i === 0 ? "Hello" : i === 1 ? "World" : `Post ${i + 1}`,
    body: `Body ${i + 1}`,
    user_id: 1,
    category: "tech",
    commentable: true,
    published_at: "2026-01-02T00:00:00Z",
  }));
const db = (count = 2) => ({ posts: posts(count), users: [{ id: 1, name: "Alice" }] });

function renderPosts(list: () => ReactNode, data: Record<string, RaRecord[]> = db()) {
  return renderAdminApp(
    <>
      <Resource name="posts" list={list} create={() => null} edit={() => null} />
      <Resource name="users" edit={() => null} recordRepresentation="name" />
    </>,
    { dataProvider: memoryDataProvider(data), path: "/posts" },
  );
}

it("DataTable 문서 예제: 글마다 작성자 참조와 수정 버튼을 보인다", async () => {
  const PostList = () => (
    <List>
      <DataTable>
        <DataTable.Col source="id" />
        <DataTable.Col label="User">
          <ReferenceField source="user_id" reference="users" />
        </DataTable.Col>
        <DataTable.Col source="title" />
        <DataTable.Col>
          <EditButton />
        </DataTable.Col>
      </DataTable>
    </List>
  );
  renderPosts(PostList);

  expect(await screen.findByText("World")).toBeTruthy();
  await waitFor(() => expect(screen.getAllByRole("link", { name: "Alice" })).toHaveLength(2));
  expect(
    screen.getAllByRole("link", { name: "수정" }).map((link) => link.getAttribute("href")),
  ).toEqual(["/posts/1", "/posts/2"]);
});

it("Empty 문서 예제: 결과가 없으면 empty로 준 안내와 CreateButton을 보인다", async () => {
  // 문서는 이름이 같은 사용자 컴포넌트를 만든다. MUI Box·Typography·Button은 기본 요소로 바꿨다.
  const Empty = () => (
    <section>
      <h4>No products available</h4>
      <p>Create one or import from a file</p>
      <CreateButton />
      <button>Import</button>
    </section>
  );
  const ProductList = () => (
    <List empty={<Empty />}>
      <DataTable>
        <DataTable.Col source="title" />
      </DataTable>
    </List>
  );
  renderPosts(ProductList, { posts: [] });

  expect(await screen.findByText("No products available")).toBeTruthy();
  expect(screen.getByRole("link", { name: "만들기" }).getAttribute("href")).toBe("/posts/create");
  expect(screen.queryByRole("table")).toBeNull();
});

it("FilterButton 문서 예제: 숨은 제목 필터를 기본값과 함께 더한다", async () => {
  // Buttons.md#filterbutton에는 코드가 없어 링크한 FilteringTutorial의 버튼·폼 예제를 쓴다.
  const postFilters = [
    <TextInput key="q" label="Search" source="q" alwaysOn />,
    <TextInput key="title" label="Title" source="title" defaultValue="Hello, World!" />,
  ];
  const PostList = () => (
    <List filters={postFilters}>
      <DataTable>
        <DataTable.Col source="title" />
      </DataTable>
    </List>
  );
  renderPosts(PostList);
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "필터 추가" }));
  await user.click(await screen.findByRole("menuitem", { name: "Title", hidden: true }));

  expect(await screen.findByDisplayValue("Hello, World!")).toBeTruthy();
});

it("FilterForm 문서 예제: ListBase 안의 필터 폼으로 목록을 거른다", async () => {
  // MUI Stack·sx 대신 기본 요소로 감싼다.
  const postFilters = [
    <SearchInput key="q" source="q" alwaysOn />,
    <TextInput key="title" label="Title" source="title" defaultValue="Hello, World!" />,
  ];
  const ListToolbar = () => (
    <header>
      <FilterForm filters={postFilters} />
      <section>
        <FilterButton filters={postFilters} />
        <CreateButton />
      </section>
    </header>
  );
  const PostList = () => (
    <ListBase>
      <ListToolbar />
      <DataTable>
        <DataTable.Col source="id" />
        <DataTable.Col source="title" />
        <DataTable.Col source="body" />
      </DataTable>
      <Pagination />
    </ListBase>
  );
  renderPosts(PostList);
  expect(await screen.findByText("Hello")).toBeTruthy();
  expect(screen.getByRole("button", { name: "필터 추가" })).toBeTruthy();

  await userEvent.setup().type(screen.getByRole("searchbox"), "Body 2");

  await waitFor(() => expect(screen.queryByText("Hello")).toBeNull(), { timeout: 3000 });
  expect(screen.getByText("World")).toBeTruthy();
});

it("List 문서 예제: 글 제목 두 개와 댓글 허용 아이콘을 보인다", async () => {
  const PostList = () => (
    <List>
      <DataTable>
        <DataTable.Col source="id" />
        <DataTable.Col source="title" />
        <DataTable.Col source="published_at" field={DateField} />
        <DataTable.Col source="category" />
        <DataTable.Col source="commentable" field={BooleanField} />
      </DataTable>
    </List>
  );
  renderPosts(PostList);

  expect(await screen.findByText("Hello")).toBeTruthy();
  expect(screen.getByText("World")).toBeTruthy();
  expect(screen.getAllByRole("img", { name: "예" })).toHaveLength(2);
  const date = new Date("2026-01-02T00:00:00Z").toLocaleDateString("ko-KR");
  expect(screen.getAllByText(date)).toHaveLength(2);
});

it("Pagination 문서 예제: rowsPerPageOptions로 준 쪽 크기를 고를 수 있다", async () => {
  const PostPagination = () => <Pagination rowsPerPageOptions={[10, 25, 50, 100]} />;
  const PostList = () => (
    <List pagination={<PostPagination />}>
      <DataTable>
        <DataTable.Col source="title" />
      </DataTable>
    </List>
  );
  renderPosts(PostList, db(30));

  expect(await screen.findByText("1-10 / 30")).toBeTruthy();
  const user = userEvent.setup();
  await user.click(screen.getByRole("combobox"));
  await user.click(await screen.findByRole("option", { name: /25/, hidden: true }));

  expect(await screen.findByText("1-25 / 30")).toBeTruthy();
});
