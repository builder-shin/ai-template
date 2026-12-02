// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { renderAdmin, ignoreConsole } from "../../../scripts/test/admin-render";
import {
  FilterList,
  FilterListItem,
  FilterLiveSearch,
  Filter,
  InfiniteList,
  List,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  SimpleList,
  TextInput,
  testDataProvider,
  type GetListParams,
} from "..";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const posts = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  title: `글 ${i + 1}`,
  views: (i + 1) * 10,
}));

function setup(ui: ReactNode, rows = posts) {
  const getList = vi.fn(async (_resource: string, params: GetListParams) => {
    const { page, perPage } = params.pagination ?? { page: 1, perPage: 10 };
    const filter = params.filter as Record<string, unknown>;
    const matched = rows.filter((row) =>
      Object.entries(filter).every(([key, value]) =>
        key === "q" ? row.title.includes(String(value)) : row[key as "id"] === value,
      ),
    );
    return {
      data: matched.slice((page - 1) * perPage, page * perPage),
      total: matched.length,
    } as never;
  });
  renderAdmin(
    <ResourceDefinitionContextProvider
      definitions={{ posts: { name: "posts", hasEdit: true, hasCreate: true } }}
    >
      <ResourceContextProvider value="posts">{ui}</ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    { dataProvider: testDataProvider({ getList }) },
  );
  return { getList, user: userEvent.setup() };
}

/** 필터 칩. 표 머리 정렬 버튼과 이름이 같을 수 있어 칩만 고른다. */
const filterChip = async (name: string) =>
  (await screen.findAllByRole("button", { name })).find((b) =>
    b.classList.contains("RaFilterChip"),
  )!;

it("SimpleList는 primaryText 보간 문자열과 함수를 행으로 보이고 행은 편집 링크다", async () => {
  setup(
    <List>
      <SimpleList primaryText="%{title}" secondaryText={(record) => `${record.views} views`} />
    </List>,
  );

  const first = await screen.findByText("글 1");
  const link = first.closest("a");
  expect(link?.getAttribute("href")).toBe("/posts/1");
  expect(link?.textContent).toContain("10 views");
  expect(screen.getAllByRole("listitem")).toHaveLength(10);
});

it("InfiniteList는 끝 표시가 보이면 다음 쪽을 이어 붙인다", async () => {
  const observers: { callback: IntersectionObserverCallback; target?: Element }[] = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      entry: (typeof observers)[number];
      constructor(callback: IntersectionObserverCallback) {
        this.entry = { callback };
        observers.push(this.entry);
      }
      observe(target: Element) {
        this.entry.target = target;
      }
      unobserve() {}
      disconnect() {}
    },
  );
  const { getList } = setup(
    <InfiniteList>
      <SimpleList primaryText={(record) => record.title} />
    </InfiniteList>,
  );
  expect(await screen.findByText("글 10")).toBeTruthy();
  expect(screen.queryByText("글 11")).toBeNull();

  const last = observers.at(-1)!;
  act(() =>
    last.callback(
      [{ isIntersecting: true, target: last.target } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    ),
  );

  expect(await screen.findByText("글 12")).toBeTruthy();
  expect(screen.getByText("글 1")).toBeTruthy();
  expect(getList).toHaveBeenLastCalledWith(
    "posts",
    expect.objectContaining({ pagination: { page: 2, perPage: 10 } }),
  );
});

it("FilterList의 항목을 누르면 필터를 켜고 다시 누르면 끈다", async () => {
  const Aside = () => (
    <FilterList label="Id" icon={null}>
      <FilterListItem label="Three" value={{ id: 3 }} />
    </FilterList>
  );
  const { getList, user } = setup(
    <List aside={<Aside />}>
      <SimpleList primaryText={(record) => record.title} />
    </List>,
  );
  await screen.findByText("글 2");

  await user.click(screen.getByRole("button", { name: "Three" }));
  await waitFor(() => expect(screen.queryByText("글 2")).toBeNull());
  expect(getList).toHaveBeenLastCalledWith("posts", expect.objectContaining({ filter: { id: 3 } }));
  expect(screen.getByRole("button", { name: "Three" }).getAttribute("aria-current")).toBe("true");

  await user.click(screen.getByRole("button", { name: "Three" }));
  expect(await screen.findByText("글 2")).toBeTruthy();
  expect(getList).toHaveBeenLastCalledWith("posts", expect.objectContaining({ filter: {} }));
});

it("FilterListItem 기본 판정은 lodash matches처럼 배열 필터가 값의 항목을 담으면 고른 것이다", async () => {
  const Aside = () => (
    <FilterList label="Tags" icon={null}>
      <FilterListItem label="A" value={{ tags: ["a"] }} />
      <FilterListItem label="AC" value={{ tags: ["a", "c"] }} />
      <FilterListItem label="Object" value={{ tags: { 0: "b" } }} />
      <FilterListItem label="AA" value={{ tags: ["a", "a"] }} />
    </FilterList>
  );
  setup(
    <List aside={<Aside />} filterDefaultValues={{ tags: ["b", "a"] }}>
      <SimpleList primaryText={(record) => record.title} />
    </List>,
    [],
  );
  const selected = async (name: string) =>
    (await screen.findByRole("button", { name })).getAttribute("aria-current");
  expect(await selected("A")).toBe("true");
  expect(await selected("AC")).toBeNull();
  expect(await selected("Object")).toBeNull();
  // lodash처럼 필터의 항목은 한 번씩만 맞춘다(["b","a"]에는 "a"가 하나뿐이다).
  expect(await selected("AA")).toBeNull();
});

it("FilterLiveSearch는 입력하면 q 필터를 건다", async () => {
  const { getList, user } = setup(
    <List aside={<FilterLiveSearch />}>
      <SimpleList primaryText={(record) => record.title} />
    </List>,
  );

  await user.type(await screen.findByRole("textbox", { name: "검색" }), "12");

  await waitFor(
    () =>
      expect(getList).toHaveBeenLastCalledWith(
        "posts",
        expect.objectContaining({ filter: { q: "12" } }),
      ),
    { timeout: 3000 },
  );
  expect(await screen.findByText("글 12")).toBeTruthy();
});

it("Filter 요소를 filters로 주면 버튼과 폼에 같은 입력이 쓰인다", async () => {
  // RHF 7.92 useController가 새 필터 입력을 렌더 중에 등록하고, ra-core FilterLiveForm이 isValid를
  // 구독해 다른 입력의 상태를 그 렌더 안에서 바꾼다(react-admin도 같다). 라이브러리 경고라 삼킨다.
  ignoreConsole("error", "Cannot update a component");
  const PostFilter = (props: object) => (
    <Filter {...props}>
      <TextInput label="Search" source="q" alwaysOn />
      <TextInput label="Title" source="title" />
    </Filter>
  );
  const { user } = setup(
    <List filters={<PostFilter />}>
      <SimpleList primaryText={(record) => record.title} />
    </List>,
  );

  expect(await screen.findByRole("textbox", { name: "Search" })).toBeTruthy();
  // 숨은 필터는 칩이다. 열면 입력이 보인다.
  await user.click(await filterChip("Title"));

  expect(await screen.findByRole("textbox", { name: "Title" })).toBeTruthy();
});
