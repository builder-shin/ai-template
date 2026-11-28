// @vitest-environment jsdom
// 목록 부품의 react-admin 5.15.7 문서 첫 Usage 예제다(D4).
import { afterEach, expect, it } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import {
  memoryDataProvider,
  renderAdminApp,
  ignoreConsole,
} from "../../../scripts/test/admin-render";
import {
  AutocompleteInput,
  BooleanField,
  CreateButton,
  DataTable,
  Datagrid,
  DatagridConfigurable,
  DateField,
  EditButton,
  Filter,
  FilterButton,
  FilterForm,
  FilterList,
  FilterListItem,
  FilterListSection,
  FilterLiveForm,
  FilterLiveSearch,
  InfiniteList,
  InfinitePagination,
  List,
  ListBase,
  Pagination,
  ReferenceField,
  ReferenceInput,
  Resource,
  SavedQueriesList,
  SearchInput,
  SelectColumnsButton,
  SimpleList,
  TextField,
  TextInput,
  TopToolbar,
  useListContext,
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

it("Datagrid 문서 예제: 글마다 작성자 참조와 수정 버튼을 보인다", async () => {
  const PostList = () => (
    <List>
      <Datagrid>
        <TextField source="id" />
        <ReferenceField source="user_id" reference="users" />
        <TextField source="title" />
        <EditButton />
      </Datagrid>
    </List>
  );
  renderPosts(PostList);

  expect(await screen.findByText("World")).toBeTruthy();
  await waitFor(() => expect(screen.getAllByRole("link", { name: "Alice" })).toHaveLength(2));
  expect(
    screen.getAllByRole("link", { name: "수정" }).map((link) => link.getAttribute("href")),
  ).toEqual(["/posts/1", "/posts/2"]);
});

it("SelectColumnsButton 문서 예제: 열 버튼이 DatagridConfigurable의 열 목록을 보인다", async () => {
  const PostListActions = () => (
    <TopToolbar>
      <SelectColumnsButton />
    </TopToolbar>
  );
  const PostList = () => (
    <List actions={<PostListActions />}>
      <DatagridConfigurable>
        <TextField source="id" />
        <TextField source="title" />
        <TextField source="author" />
        <TextField source="year" />
      </DatagridConfigurable>
    </List>
  );
  renderPosts(PostList);
  const user = userEvent.setup();
  expect(await screen.findByText("World")).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "열" }));
  const boxes = await screen.findAllByRole("checkbox", { hidden: true });
  const toggles = boxes.filter((box) => (box as HTMLInputElement).name.match(/^\d$/));
  expect(toggles.map((box) => (box as HTMLInputElement).checked)).toEqual([true, true, true, true]);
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
  // RHF 7.92 useController가 새 필터 입력을 렌더 중에 등록하고, ra-core FilterLiveForm이 isValid를
  // 구독해 다른 입력의 상태를 그 렌더 안에서 바꾼다(react-admin도 같다). 라이브러리 경고라 삼킨다.
  ignoreConsole("error", "Cannot update a component");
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
  const item = await screen.findByRole("menuitemcheckbox", { name: "Title", hidden: true });
  expect(item.getAttribute("aria-checked")).toBe("false");
  await user.click(item);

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

it("SimpleList 문서 예제: 세 줄 문구를 보이고 rowClick 함수로 편집·상세를 고른다", async () => {
  // rowSx(MUI sx)는 받지 않아 뺐다.
  const PostList = () => (
    <List>
      <SimpleList
        primaryText={(record) => record.title}
        secondaryText={(record) => `${record.views} views`}
        tertiaryText={(record) => new Date(record.published_at).toLocaleDateString()}
        rowClick={(_id, _resource, record) => (record.canEdit ? "edit" : "show")}
      />
    </List>
  );
  renderAdminApp(
    <Resource
      name="posts"
      list={PostList}
      edit={() => <p>edit page</p>}
      show={() => <p>show page</p>}
    />,
    {
      dataProvider: memoryDataProvider({
        posts: posts().map((post, i) => ({ ...post, views: (i + 1) * 100, canEdit: i === 0 })),
      }),
      path: "/posts",
    },
  );

  expect(await screen.findByText("Hello")).toBeTruthy();
  expect(screen.getByText("200 views")).toBeTruthy();
  const date = new Date("2026-01-02T00:00:00Z").toLocaleDateString();
  expect(screen.getAllByText(date)).toHaveLength(2);

  await userEvent.setup().click(screen.getByRole("button", { name: /World/ }));
  expect(await screen.findByText("show page")).toBeTruthy();
});

it("InfiniteList 문서 예제: 책 목록을 DataTable로 보인다", async () => {
  const BookList = () => (
    <InfiniteList>
      <DataTable>
        <DataTable.Col source="id" />
        <DataTable.Col source="title" />
        <DataTable.Col source="author" field={DateField} />
      </DataTable>
    </InfiniteList>
  );
  renderAdminApp(<Resource name="books" list={BookList} />, {
    dataProvider: memoryDataProvider({
      books: [
        { id: 1, title: "War and Peace", author: "2026-01-02T00:00:00Z" },
        { id: 2, title: "Les Misérables", author: "2026-01-03T00:00:00Z" },
      ],
    }),
    path: "/books",
  });

  expect(await screen.findByText("War and Peace")).toBeTruthy();
  expect(screen.getByText("Les Misérables")).toBeTruthy();
});

it("InfinitePagination 문서 예제: 끝 표시 옆에 전체 건수를 보인다", async () => {
  // MUI Box·Card·Typography는 기본 요소로 바꿨다.
  const CustomPagination = () => {
    const { total } = useListContext();
    return (
      <>
        <InfinitePagination />
        {(total ?? 0) > 0 && (
          <aside>
            <p>{total} results</p>
          </aside>
        )}
      </>
    );
  };
  const BookList = () => (
    <InfiniteList pagination={<CustomPagination />}>
      <DataTable>
        <DataTable.Col source="title" />
      </DataTable>
    </InfiniteList>
  );
  renderPosts(BookList, db(3));

  expect(await screen.findByText("3 results")).toBeTruthy();
});

it("FilterList 문서 예제: 사이드바의 항목으로 뉴스레터 구독자를 거른다", async () => {
  // MUI Card·아이콘은 뺐다.
  const PostFilterSidebar = () => (
    <aside>
      <SavedQueriesList />
      <FilterLiveSearch />
      <FilterList label="Subscribed to newsletter" icon={null}>
        <FilterListItem label="Yes" value={{ has_newsletter: true }} />
        <FilterListItem label="No" value={{ has_newsletter: false }} />
      </FilterList>
      <FilterList label="Category" icon={null}>
        <FilterListItem label="Tests" value={{ category: "tests" }} />
        <FilterListItem label="News" value={{ category: "news" }} />
        <FilterListItem label="Deals" value={{ category: "deals" }} />
        <FilterListItem label="Tutorials" value={{ category: "tutorials" }} />
      </FilterList>
    </aside>
  );
  const PostList = () => (
    <List aside={<PostFilterSidebar />}>
      <DataTable>
        <DataTable.Col source="title" />
      </DataTable>
    </List>
  );
  renderPosts(PostList, {
    posts: posts().map((post, i) => ({ ...post, has_newsletter: i === 0 })),
  });
  expect(await screen.findByText("World")).toBeTruthy();
  expect(screen.getByText("Subscribed to newsletter")).toBeTruthy();

  await userEvent.setup().click(screen.getByRole("button", { name: "Yes" }));

  await waitFor(() => expect(screen.queryByText("World")).toBeNull());
  expect(screen.getByText("Hello")).toBeTruthy();
  expect(screen.getByRole("button", { name: "현재 검색 저장..." })).toBeTruthy();
});

it("SavedQueriesList 문서 예제: 사이드바에 저장한 검색 목록과 도움말을 보인다", async () => {
  // MUI Card·아이콘은 뺐다. FilterList 항목은 문서의 "..." 자리를 채운 것이다.
  const SongFilterSidebar = () => (
    <aside>
      <SavedQueriesList />
      <FilterList label="Record Company" icon={null}>
        <FilterListItem label="Tech" value={{ category: "tech" }} />
      </FilterList>
      <FilterList label="Released" icon={null}>
        <FilterListItem label="2026" value={{ published_at: "2026-01-02T00:00:00Z" }} />
      </FilterList>
    </aside>
  );
  const SongList = () => (
    <List aside={<SongFilterSidebar />}>
      <DataTable>
        <DataTable.Col source="title" />
      </DataTable>
    </List>
  );
  renderPosts(SongList);
  expect(await screen.findByText("Hello")).toBeTruthy();
  expect(screen.getByText("저장한 검색")).toBeTruthy();
  expect(screen.getByText("Released")).toBeTruthy();
  expect(
    screen.getByRole("img", { name: "목록을 필터링한 뒤 이 검색을 저장해 두세요" }),
  ).toBeTruthy();

  await userEvent.setup().click(screen.getByRole("button", { name: "Tech" }));
  expect(await screen.findByRole("button", { name: "현재 검색 저장..." })).toBeTruthy();
});

it("FilterListItem 문서 예제: isSelected·toggleFilter로 분류를 여러 개 고른다", async () => {
  const CategoriesFilter = () => {
    const isSelected = (value: { category: string }, filters: { categories?: string[] }) => {
      const categories = filters.categories || [];
      return categories.includes(value.category);
    };
    const toggleFilter = (value: { category: string }, filters: { categories?: string[] }) => {
      const categories = filters.categories || [];
      return {
        ...filters,
        categories: categories.includes(value.category)
          ? categories.filter((v) => v !== value.category)
          : [...categories, value.category],
      };
    };
    return (
      <FilterList label="Categories" icon={null}>
        {["Tests", "News", "Deals", "Tutorials"].map((label) => (
          <FilterListItem
            key={label}
            label={label}
            value={{ category: label.toLowerCase() }}
            isSelected={isSelected}
            toggleFilter={toggleFilter}
          />
        ))}
      </FilterList>
    );
  };
  const PostList = () => (
    <List aside={<CategoriesFilter />}>
      <DataTable>
        <DataTable.Col source="title" />
      </DataTable>
    </List>
  );
  renderPosts(PostList);
  const user = userEvent.setup();

  const selected = (name: string) =>
    screen.getByRole("button", { name }).getAttribute("aria-current");
  await user.click(await screen.findByRole("button", { name: "Tests" }));
  // ra-core setFilters는 setTimeout(0) 뒤에 URL을 바꾼다. 그 전에 News를 누르면 항목이 옛 filterValues로
  // 새 필터를 만들어 Tests가 빠진다(사람은 그 사이에 못 누른다). 화면이 바뀐 것을 본 뒤 누른다.
  await waitFor(() => expect(selected("Tests")).toBe("true"));
  await user.click(screen.getByRole("button", { name: "News" }));

  await waitFor(() => expect(selected("News")).toBe("true"));
  expect(selected("Tests")).toBe("true");
  expect(screen.getByRole("button", { name: "Deals" }).getAttribute("aria-current")).toBeNull();
});

it("FilterListSection 문서 예제: 제목·작성자 칸을 FilterList와 같은 머리로 보인다", async () => {
  // FilterLiveForm 문서의 예제다. MUI Card·아이콘은 뺐다.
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
          { id: 1, title: "War and Peace", authorId: 1, year: 1869 },
          { id: 2, title: "Pride and Prejudice", authorId: 2, year: 1813 },
        ],
        authors: [
          { id: 1, name: "Leo Tolstoy" },
          { id: 2, name: "Jane Austen" },
        ],
      }),
      path: "/books",
    },
  );
  expect(await screen.findByText("Pride and Prejudice")).toBeTruthy();
  expect(screen.getByText("Century")).toBeTruthy();
  // 머리 하나와 AutocompleteInput 라벨 하나다.
  expect(screen.getAllByText("Author")).toHaveLength(2);

  await userEvent.setup().type(screen.getByRole("textbox", { name: "Title" }), "War");

  await waitFor(() => expect(screen.queryByText("Pride and Prejudice")).toBeNull(), {
    timeout: 3000,
  });
  expect(screen.getByText("War and Peace")).toBeTruthy();
});

it("FilterLiveSearch 문서 예제: 사이드바 검색어로 목록을 거른다", async () => {
  // 문서의 LastVisitedFilter 등은 다른 파일의 사용자 컴포넌트라 뺐다.
  const FilterSidebar = () => (
    <aside>
      <FilterLiveSearch source="q" label="Search" />
    </aside>
  );
  const CustomerList = () => (
    <List aside={<FilterSidebar />}>
      <DataTable>
        <DataTable.Col source="title" />
      </DataTable>
    </List>
  );
  renderPosts(CustomerList);
  expect(await screen.findByText("Hello")).toBeTruthy();

  await userEvent.setup().type(screen.getByRole("textbox", { name: "Search" }), "World");

  await waitFor(() => expect(screen.queryByText("Hello")).toBeNull(), { timeout: 3000 });
  expect(screen.getByText("World")).toBeTruthy();
});

it("Filter 문서 예제: Filter 요소 하나가 폼과 버튼에 같은 입력을 준다", async () => {
  // Filter.tsx JSDoc 예제다(List 문서의 filters 절에는 Filter 코드가 없다).
  const PostFilter = (props: object) => (
    <Filter {...props}>
      <TextInput label="Search" source="q" alwaysOn />
      <TextInput label="Title" source="title" defaultValue="Hello, World!" />
    </Filter>
  );
  const PostList = () => (
    <List filters={<PostFilter />}>
      <DataTable>
        <DataTable.Col source="title" />
      </DataTable>
    </List>
  );
  renderPosts(PostList);
  const user = userEvent.setup();
  expect(await screen.findByRole("textbox", { name: "Search" })).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "필터 추가" }));
  const item = await screen.findByRole("menuitemcheckbox", { name: "Title", hidden: true });
  expect(item.getAttribute("aria-checked")).toBe("false");
  await user.click(item);

  expect(await screen.findByDisplayValue("Hello, World!")).toBeTruthy();
});
