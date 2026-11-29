// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { renderAdmin } from "../../../scripts/test/admin-render";
import {
  FilterButton,
  FilterList,
  FilterListItem,
  List,
  ListContextProvider,
  memoryStore,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  SavedQueriesList,
  SimpleList,
  TextInput,
  testDataProvider,
  type GetListParams,
} from "..";
import { Icon } from "@astryxdesign/core/Icon";

afterEach(() => {
  cleanup();
  // 본문의 단언이 실패해도 console.error spy가 다음 시험에 남지 않는다.
  vi.restoreAllMocks();
});

const posts = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, title: `글 ${i + 1}`, views: i }));

// ra-core 타입은 displayedFilters를 배열로 적지만 실제 값은 객체다.
/** 기본 목록 쿼리(id ASC, 10개)에 views 필터를 건 저장 쿼리 */
const saved = (label: string, views: number, extra: Record<string, unknown> = {}) => ({
  label,
  value: {
    filter: { views },
    sort: { field: "id", order: "ASC" },
    perPage: 10,
    displayedFilters: {},
    ...extra,
  },
});

function setup(ui: ReactNode, savedQueries: unknown[] = []) {
  const getList = vi.fn(async (_resource: string, params: GetListParams) => {
    const { page, perPage } = params.pagination ?? { page: 1, perPage: 10 };
    const filter = params.filter as Record<string, unknown>;
    const matched = posts.filter((row) =>
      Object.entries(filter).every(([key, value]) => row[key as "id"] === value),
    );
    return {
      data: matched.slice((page - 1) * perPage, page * perPage),
      total: matched.length,
    } as never;
  });
  const store = memoryStore({ "posts.savedQueries": savedQueries });
  renderAdmin(
    <ResourceDefinitionContextProvider definitions={{ posts: { name: "posts" } }}>
      <ResourceContextProvider value="posts">{ui}</ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    { dataProvider: testDataProvider({ getList }), store },
  );
  return { getList, store, user: userEvent.setup() };
}

const Aside = () => (
  <>
    <SavedQueriesList />
    <FilterList label="Views" icon={null}>
      <FilterListItem label="Three" value={{ views: 3 }} />
    </FilterList>
  </>
);

const filters = [<TextInput key="title" source="title" />];

it("현재 필터를 이름으로 저장하면 SavedQueriesList에 항목이 생기고 store에 남는다", async () => {
  const { store, user } = setup(
    <List aside={<Aside />}>
      <SimpleList primaryText={(record) => record.title} />
    </List>,
  );
  await screen.findByText("글 2");
  // 필터가 없으면 저장 버튼 대신 도움말이다.
  expect(screen.queryByRole("button", { name: "현재 검색 저장..." })).toBeNull();
  expect(
    screen.getByRole("img", { name: "목록을 필터링한 뒤 이 검색을 저장해 두세요" }),
  ).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "Three" }));
  await waitFor(() => expect(screen.queryByText("글 2")).toBeNull());
  await user.click(screen.getByRole("button", { name: "현재 검색 저장..." }));
  const dialog = await screen.findByRole("dialog", {
    name: "현재 검색을 다음 이름으로 저장",
    hidden: true,
  });
  await user.type(within(dialog).getByRole("textbox", { name: "검색 이름", hidden: true }), "셋");
  await user.click(within(dialog).getByRole("button", { name: "저장", hidden: true }));

  await waitFor(() =>
    expect(screen.queryByRole("dialog", { name: "현재 검색을 다음 이름으로 저장" })).toBeNull(),
  );
  const item = await screen.findByRole("button", { name: "셋" });
  expect(item.getAttribute("aria-current")).toBe("true");
  expect(store.getItem("posts.savedQueries")).toEqual([
    {
      label: "셋",
      value: {
        filter: { views: 3 },
        sort: { field: "id", order: "ASC" },
        perPage: 10,
        displayedFilters: {},
      },
    },
  ]);
  // 저장한 현재 쿼리에는 지우기 버튼이 보인다.
  expect(screen.getByRole("button", { name: "저장한 검색 제거" })).toBeTruthy();
});

it("저장한 쿼리를 고르면 filter·sort·perPage로 getList를 부른다", async () => {
  const popular = saved("인기", 11, { sort: { field: "views", order: "DESC" }, perPage: 5 });
  const { getList, user } = setup(
    <List filters={filters} actions={<FilterButton />} aside={<Aside />}>
      <SimpleList primaryText={(record) => record.title} />
    </List>,
    [popular, saved("넷", 3)],
  );
  await screen.findByText("글 2");

  // FilterButton 메뉴의 저장 쿼리는 filter·sort·perPage를 모두 적용한다.
  await user.click(screen.getByRole("button", { name: "필터 추가" }));
  await user.click(await screen.findByRole("menuitem", { name: "인기", hidden: true }));
  await waitFor(() =>
    expect(getList).toHaveBeenLastCalledWith(
      "posts",
      expect.objectContaining({
        filter: { views: 11 },
        sort: { field: "views", order: "DESC" },
        pagination: { page: 1, perPage: 5 },
      }),
    ),
  );
  expect(await screen.findByRole("button", { name: "인기" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "인기" }).getAttribute("aria-current")).toBe("true");

  // 사이드바 항목은 react-admin처럼 filter만 바꾸고 첫 쪽으로 간다.
  await user.click(screen.getByRole("button", { name: "넷" }));
  await waitFor(() =>
    expect(getList).toHaveBeenLastCalledWith(
      "posts",
      expect.objectContaining({ filter: { views: 3 }, pagination: { page: 1, perPage: 5 } }),
    ),
  );
});

it("저장한 쿼리를 다시 고르면 기본 쿼리로 돌린다", async () => {
  const { getList, user } = setup(
    <List aside={<Aside />}>
      <SimpleList primaryText={(record) => record.title} />
    </List>,
    [saved("넷", 3)],
  );
  await screen.findByText("글 2");

  await user.click(screen.getByRole("button", { name: "넷" }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "넷" }).getAttribute("aria-current")).toBe("true"),
  );
  await user.click(screen.getByRole("button", { name: "넷" }));
  expect(await screen.findByText("글 2")).toBeTruthy();
  expect(getList).toHaveBeenLastCalledWith("posts", expect.objectContaining({ filter: {} }));
});

it("저장한 쿼리를 지우면 확인 뒤 목록에서 사라진다", async () => {
  const { store, user } = setup(
    <List aside={<Aside />}>
      <SimpleList primaryText={(record) => record.title} />
    </List>,
    [saved("넷", 3), saved("다섯", 4)],
  );
  await screen.findByText("글 2");
  await user.click(screen.getByRole("button", { name: "넷" }));

  await user.click(await screen.findByRole("button", { name: "저장한 검색 제거" }));
  const dialog = await screen.findByRole("alertdialog", {
    name: "저장한 검색을 제거하시겠습니까?",
    hidden: true,
  });
  // 취소하면 남는다.
  await user.click(within(dialog).getByRole("button", { name: "취소", hidden: true }));
  expect(screen.getByRole("button", { name: "넷" })).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "저장한 검색 제거" }));
  await user.click(
    within(
      await screen.findByRole("alertdialog", {
        name: "저장한 검색을 제거하시겠습니까?",
        hidden: true,
      }),
    ).getByRole("button", { name: "확인", hidden: true }),
  );

  await waitFor(() => expect(screen.queryByRole("button", { name: "넷" })).toBeNull());
  expect(screen.queryByRole("alertdialog", { name: "저장한 검색을 제거하시겠습니까?" })).toBeNull();
  expect(store.getItem("posts.savedQueries")).toEqual([saved("다섯", 4)]);
});

it("FilterButton 메뉴는 현재 쿼리를 저장하거나 저장한 현재 쿼리를 지운다", async () => {
  const { store, user } = setup(
    <List filters={filters} actions={<FilterButton />} aside={<Aside />}>
      <SimpleList primaryText={(record) => record.title} />
    </List>,
  );
  await screen.findByText("글 2");
  await user.click(screen.getByRole("button", { name: "Three" }));
  await waitFor(() => expect(screen.queryByText("글 2")).toBeNull());

  await user.click(screen.getByRole("button", { name: "필터 추가" }));
  await user.click(
    await screen.findByRole("menuitem", { name: "현재 검색 저장...", hidden: true }),
  );
  const dialog = await screen.findByRole("dialog", {
    name: "현재 검색을 다음 이름으로 저장",
    hidden: true,
  });
  // 이름 칸에서 Enter를 눌러도 저장한다(react-admin의 form submit).
  await user.type(
    within(dialog).getByRole("textbox", { name: "검색 이름", hidden: true }),
    "셋{Enter}",
  );
  await waitFor(() => expect(store.getItem("posts.savedQueries")).toHaveLength(1));

  await user.click(screen.getByRole("button", { name: "필터 추가" }));
  expect(screen.queryByRole("menuitem", { name: "현재 검색 저장...", hidden: true })).toBeNull();
  await user.click(await screen.findByRole("menuitem", { name: '검색 "셋" 제거', hidden: true }));
  await user.click(
    within(
      await screen.findByRole("alertdialog", {
        name: "저장한 검색을 제거하시겠습니까?",
        hidden: true,
      }),
    ).getByRole("button", { name: "확인", hidden: true }),
  );
  await waitFor(() => expect(store.getItem("posts.savedQueries")).toEqual([]));
});

it("disableSaveQuery면 FilterButton에 저장 항목이 없다", async () => {
  const { user } = setup(
    <List filters={filters} actions={<FilterButton disableSaveQuery />} aside={<Aside />}>
      <SimpleList primaryText={(record) => record.title} />
    </List>,
  );
  await screen.findByText("글 2");
  await user.click(screen.getByRole("button", { name: "Three" }));
  await waitFor(() => expect(screen.queryByText("글 2")).toBeNull());

  await user.click(screen.getByRole("button", { name: "필터 추가" }));
  expect(
    await screen.findByRole("menuitem", { name: "모든 필터 제거", hidden: true }),
  ).toBeTruthy();
  expect(screen.queryByRole("menuitem", { name: "현재 검색 저장...", hidden: true })).toBeNull();
});

it("FilterButton은 resource가 없고 저장을 끄지 않으면 오류를 던진다", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const ui = (disableSaveQuery: boolean) => (
    <ListContextProvider value={{ filterValues: {}, displayedFilters: {} } as never}>
      <FilterButton filters={filters} disableSaveQuery={disableSaveQuery} />
    </ListContextProvider>
  );
  renderAdmin(ui(true));
  expect(await screen.findByRole("button", { name: "필터 추가" })).toBeTruthy();
  cleanup();

  // 라우터의 기본 오류 경계가 던진 오류 문구를 보인다.
  renderAdmin(ui(false));
  expect(
    await screen.findAllByText(/<FilterButton> must be called inside a ResourceContextProvider/),
  ).not.toHaveLength(0);
});

const lucide = (element: Element) => element.querySelector("svg")?.getAttribute("class");

it("FilterButton 저장·지우기 항목과 머리 버튼은 react-admin과 같은 뜻의 아이콘이다", async () => {
  const { user } = setup(
    <List filters={filters} actions={<FilterButton />} aside={<Aside />}>
      <SimpleList primaryText={(record) => record.title} />
    </List>,
    [saved("넷", 4)],
  );
  await screen.findByText("글 2");
  await user.click(screen.getByRole("button", { name: "Three" }));
  await waitFor(() => expect(screen.queryByText("글 2")).toBeNull());
  // ra AddCircleOutline·RemoveCircleOutline
  expect(lucide(screen.getByRole("button", { name: "현재 검색 저장..." }))).toContain(
    "lucide-circle-plus",
  );
  await user.click(screen.getByRole("button", { name: "필터 추가" }));
  // ra BookmarkAdd
  expect(
    lucide(await screen.findByRole("menuitem", { name: "현재 검색 저장...", hidden: true })),
  ).toContain("lucide-bookmark-plus");
  await user.keyboard("{Escape}");

  await user.click(screen.getByRole("button", { name: "넷" }));
  expect(lucide(await screen.findByRole("button", { name: "저장한 검색 제거" }))).toContain(
    "lucide-circle-minus",
  );
  await user.click(screen.getByRole("button", { name: "필터 추가" }));
  // ra BookmarkRemove
  expect(
    lucide(await screen.findByRole("menuitem", { name: '검색 "넷" 제거', hidden: true })),
  ).toContain("lucide-bookmark-minus");
});

it("SavedQueriesList 문서 예제(icon): 머리 왼쪽에 준 아이콘을 보인다", async () => {
  // MUI BookmarkBorder 대신 Astryx Icon, Card 대신 기본 요소다. "..."는 항목 하나로 채웠다.
  const SongFilterSidebar = () => (
    <aside>
      <SavedQueriesList icon={<Icon icon="ra:savedQuery" />} />
      <FilterList label="Record Company" icon={null}>
        <FilterListItem label="Tech" value={{ views: 3 }} />
      </FilterList>
      <FilterList label="Released" icon={null}>
        <FilterListItem label="2026" value={{ views: 4 }} />
      </FilterList>
    </aside>
  );
  setup(
    <List aside={<SongFilterSidebar />}>
      <SimpleList primaryText={(record) => record.title} />
    </List>,
  );
  const heading = await screen.findByText("저장한 검색");
  expect(screen.getByText("Released")).toBeTruthy();
  expect(heading.closest("[class]")?.parentElement?.querySelector(".lucide-bookmark")).toBeTruthy();
});
