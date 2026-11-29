// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { createI18nProvider, renderAdmin, ignoreConsole } from "../../../scripts/test/admin-render";
import {
  DataTable,
  List,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  SearchInput,
  testDataProvider,
  TextInput,
  useLocation,
  type GetListParams,
  type I18nProvider,
} from "..";

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

// resources.posts.* 키는 Task 13이 앱 카탈로그에 더한다. 여기서는 테스트가 직접 준다(F8).
const messages: Record<string, string> = {
  "resources.posts.name": "글",
  "resources.posts.fields.title": "제목",
};
const base = createI18nProvider();
const i18nProvider: I18nProvider = {
  ...base,
  translate: (key, options) => messages[key] ?? base.translate(key, options),
};

const posts = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, title: `글 ${i + 1}` }));

function setup(ui: ReactNode, rows = posts, initialEntries?: string[]) {
  const getList = vi.fn(async (_resource: string, params: GetListParams) => {
    const { page, perPage } = params.pagination ?? { page: 1, perPage: 10 };
    return { data: rows.slice((page - 1) * perPage, page * perPage), total: rows.length } as never;
  });
  renderAdmin(
    <ResourceDefinitionContextProvider
      definitions={{ posts: { name: "posts", hasCreate: true, hasEdit: true } }}
    >
      <ResourceContextProvider value="posts">{ui}</ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    {
      dataProvider: testDataProvider({ getList }),
      i18nProvider,
      ...(initialEntries ? { initialEntries } : {}),
    },
  );
  return { getList, user: userEvent.setup() };
}

const table = (
  <DataTable>
    <DataTable.Col source="title" />
  </DataTable>
);

it("List는 perPage 10과 sort로 getList를 부르고 결과와 총수를 보인다", async () => {
  const { getList } = setup(<List sort={{ field: "title", order: "ASC" }}>{table}</List>);

  expect(await screen.findByText("글 1")).toBeTruthy();
  expect(getList).toHaveBeenCalledWith(
    "posts",
    expect.objectContaining({
      pagination: { page: 1, perPage: 10 },
      sort: { field: "title", order: "ASC" },
    }),
  );
  expect(screen.getAllByRole("row")).toHaveLength(11);
  expect(screen.getByText("1-10 / 12")).toBeTruthy();
});

it("SearchInput 필터를 입력하면 debounce 뒤 filter.q로 다시 부른다", async () => {
  const { getList, user } = setup(
    <List filters={[<SearchInput key="q" alwaysOn />]}>{table}</List>,
  );

  await user.type(await screen.findByRole("searchbox"), "안녕");

  await waitFor(
    () =>
      expect(getList).toHaveBeenLastCalledWith(
        "posts",
        expect.objectContaining({ filter: { q: "안녕" } }),
      ),
    { timeout: 3000 },
  );
});

it("FilterButton으로 숨은 필터를 보이게 하고 다시 숨긴다", async () => {
  // RHF 7.92 useController가 새 필터 입력을 렌더 중에 등록하고, ra-core FilterLiveForm이 isValid를
  // 구독해 다른 입력의 상태를 그 렌더 안에서 바꾼다(react-admin도 같다). 라이브러리 경고라 삼킨다.
  ignoreConsole("error", "Cannot update a component");
  const { user } = setup(
    <List filters={[<SearchInput key="q" alwaysOn />, <TextInput key="title" source="title" />]}>
      {table}
    </List>,
  );

  await user.click(await screen.findByRole("button", { name: "필터 추가" }));
  const item = await screen.findByRole("menuitemcheckbox", { name: "제목", hidden: true });
  expect(item.getAttribute("aria-checked")).toBe("false");
  const trigger = screen.getByRole("button", { name: "필터 추가" });
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  await user.click(item);
  expect(await screen.findByRole("textbox", { name: "제목" })).toBeTruthy();
  // hasCloseOnSelect: 고르면 메뉴가 닫힌다(체크 항목의 Astryx 기본은 열어 둔다).
  await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("false"));
  await user.click(screen.getByRole("button", { name: "필터 추가" }));
  const checked = await screen.findByRole("menuitemcheckbox", { name: "제목", hidden: true });
  expect(checked.getAttribute("aria-checked")).toBe("true");
  await user.keyboard("{Escape}");

  await user.click(screen.getByRole("button", { name: "이 필터 제거" }));
  await waitFor(() => expect(screen.queryByRole("textbox", { name: "제목" })).toBeNull());
});

it("FilterButton으로 보인 필터는 react-admin처럼 50ms 뒤 그 입력에 초점이 간다", async () => {
  const { user } = setup(
    <List filters={[<SearchInput key="q" alwaysOn />, <TextInput key="title" source="title" />]}>
      {table}
    </List>,
  );

  await user.click(await screen.findByRole("button", { name: "필터 추가" }));
  const item = await screen.findByRole("menuitemcheckbox", { name: "제목", hidden: true });
  // 입력은 클릭 뒤 비동기 렌더로 생긴다. 부하에서 실제 50ms가 그 렌더보다 먼저 지나지 않게
  // 초점 타이머만 붙잡았다가 입력이 생긴 뒤 실행한다.
  const realSetTimeout = setTimeout;
  const held: (() => void)[] = [];
  const timers = vi.spyOn(window, "setTimeout").mockImplementation(((
    handler: () => void,
    delay?: number,
  ) => {
    if (delay !== 50) return realSetTimeout(handler, delay);
    held.push(handler);
    return 0;
  }) as typeof setTimeout);
  await user.click(item);
  const input = await screen.findByRole("textbox", { name: "제목" });
  timers.mockRestore();
  expect(held).toHaveLength(1);
  expect(document.activeElement).not.toBe(input);
  act(() => held[0]!());
  expect(document.activeElement).toBe(input);
  // 메뉴가 클릭 때 건 나머지 타이머(최대 400ms)가 초점을 다시 가져가지 않는다.
  await act(() => new Promise((resolve) => setTimeout(resolve, 500)));
  expect(document.activeElement).toBe(input);
});

it("Pagination에서 다음 쪽을 누르면 page 2로 부른다", async () => {
  const { getList, user } = setup(<List>{table}</List>);

  await user.click(await screen.findByRole("button", { name: "다음 페이지로 이동" }));

  expect(await screen.findByText("글 11")).toBeTruthy();
  expect(getList).toHaveBeenLastCalledWith(
    "posts",
    expect.objectContaining({ pagination: { page: 2, perPage: 10 } }),
  );
});

it("결과도 필터도 없으면 Empty와 CreateButton을 보인다", async () => {
  setup(<List>{table}</List>, []);

  expect(await screen.findByText("글이(가) 아직 없습니다.")).toBeTruthy();
  expect(screen.getByRole("link", { name: "만들기" }).getAttribute("href")).toBe("/posts/create");
  expect(screen.queryByRole("table")).toBeNull();
});

const LocationSearch = () => (
  <output aria-label="search">{decodeURIComponent(useLocation().search)}</output>
);

it("SearchInput 입력은 debounce 500ms 전에는 getList를 다시 부르지 않는다", async () => {
  const { getList } = setup(<List filters={[<SearchInput key="q" alwaysOn />]}>{table}</List>);
  const input = await screen.findByRole("searchbox");
  await screen.findByText("글 1");
  const calls = getList.mock.calls.length;
  vi.useFakeTimers();

  fireEvent.change(input, { target: { value: "글 12" } });
  act(() => vi.advanceTimersByTime(499));
  expect(getList).toHaveBeenCalledTimes(calls);

  // FilterLiveForm과 useListParams가 각각 500ms를 기다린다.
  act(() => vi.advanceTimersByTime(1100));
  vi.useRealTimers();
  await waitFor(() =>
    expect(getList).toHaveBeenLastCalledWith(
      "posts",
      expect.objectContaining({ filter: { q: "글 12" } }),
    ),
  );
});

it("목록 상태는 URL 쿼리와 동기화되고 URL로 열면 그 상태로 부른다", async () => {
  const { getList, user } = setup(
    <>
      <List>{table}</List>
      <LocationSearch />
    </>,
    posts,
    ["/posts?page=2&perPage=5&sort=title&order=DESC"],
  );

  expect(await screen.findByText("글 6")).toBeTruthy();
  expect(getList).toHaveBeenCalledWith(
    "posts",
    expect.objectContaining({
      pagination: { page: 2, perPage: 5 },
      sort: { field: "title", order: "DESC" },
    }),
  );

  await user.click(screen.getByRole("button", { name: "다음 페이지로 이동" }));

  expect(await screen.findByText("글 11")).toBeTruthy();
  const search = screen.getByRole("status", { name: "search", hidden: true }).textContent ?? "";
  expect(new URLSearchParams(search).get("page")).toBe("3");
  expect(new URLSearchParams(search).get("perPage")).toBe("5");
  expect(new URLSearchParams(search).get("sort")).toBe("title");
  expect(new URLSearchParams(search).get("order")).toBe("DESC");
});

it("쪽 크기를 바꾸면 perPage로 다시 부르고 1쪽으로 간다", async () => {
  const { getList, user } = setup(<List>{table}</List>, posts, ["/posts?page=2"]);
  expect(await screen.findByText("글 11")).toBeTruthy();

  await user.click(screen.getByRole("combobox", { name: "페이지당 행 수:" }));
  await user.click(await screen.findByRole("option", { name: "25", hidden: true }));

  expect(await screen.findByText("글 1")).toBeTruthy();
  expect(getList).toHaveBeenLastCalledWith(
    "posts",
    expect.objectContaining({ pagination: { page: 1, perPage: 25 } }),
  );
});

it("aside는 목록 옆(가로 줄의 형제)에 그린다", async () => {
  setup(<List aside={<aside aria-label="사이드바" />}>{table}</List>);

  const table_ = await screen.findByRole("table");
  const aside = screen.getByRole("complementary", { name: "사이드바" });
  const row = aside.parentElement!;
  expect(row.getAttribute("data-direction")).toBe("horizontal");
  expect(row.contains(table_)).toBe(true);
  expect(aside.contains(table_)).toBe(false);
});

it("emptyWhileLoading이면 첫 응답 전에는 툴바·제목 없이 비우고 응답 뒤에 그린다", async () => {
  let resolve: (value: { data: typeof posts; total: number }) => void = () => undefined;
  const getList = vi.fn(
    () =>
      new Promise((done) => {
        resolve = done as typeof resolve;
      }),
  );
  renderAdmin(
    <ResourceContextProvider value="posts">
      <List emptyWhileLoading filters={[<SearchInput key="q" alwaysOn />]}>
        {table}
      </List>
    </ResourceContextProvider>,
    { dataProvider: testDataProvider({ getList: getList as never }), i18nProvider },
  );
  await waitFor(() => expect(getList).toHaveBeenCalled());
  expect(screen.queryByRole("searchbox")).toBeNull();
  await act(async () => resolve({ data: posts.slice(0, 2), total: 2 }));
  expect(await screen.findByText("글 1")).toBeTruthy();
  expect(screen.getByRole("searchbox")).toBeTruthy();
});
