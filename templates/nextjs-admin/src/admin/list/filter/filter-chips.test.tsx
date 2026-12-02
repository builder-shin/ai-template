// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createI18nProvider,
  memoryDataProvider,
  renderAdmin,
} from "../../../../scripts/test/admin-render";
import {
  DataTable,
  List,
  memoryStore,
  ReferenceInput,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  SearchInput,
  SelectInput,
  type I18nProvider,
} from "../..";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const messages: Record<string, string> = {
  "resources.posts.fields.title": "제목",
  "resources.posts.fields.status": "상태",
  "resources.posts.fields.authorId": "작성자",
};
const base = createI18nProvider();
const i18nProvider: I18nProvider = {
  ...base,
  translate: (key, options) => messages[key] ?? base.translate(key, options),
};

const statusChoices = [
  { id: "draft", name: "초안" },
  { id: "published", name: "게시됨" },
];

const filters = [
  <SearchInput key="q" source="q" alwaysOn />,
  <SelectInput key="status" source="status" choices={statusChoices} />,
  <ReferenceInput key="authorId" source="authorId" reference="users" />,
];

function setup(
  { initialEntries, savedQueries = [] as unknown[] } = {} as {
    initialEntries?: string[];
    savedQueries?: unknown[];
  },
) {
  const dataProvider = memoryDataProvider({
    posts: [
      { id: 1, title: "첫 글", status: "draft", authorId: 1 },
      { id: 2, title: "둘째 글", status: "published", authorId: 2 },
    ],
    users: [
      { id: 1, name: "김철수" },
      { id: 2, name: "이영희" },
    ],
  });
  const getList = vi.spyOn(dataProvider, "getList");
  renderAdmin(
    <ResourceDefinitionContextProvider
      definitions={{
        posts: { name: "posts" },
        users: { name: "users", recordRepresentation: "name" },
      }}
    >
      <ResourceContextProvider value="posts">
        <List filters={filters}>
          <DataTable>
            <DataTable.Col source="title" />
          </DataTable>
        </List>
      </ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    {
      dataProvider,
      i18nProvider,
      store: memoryStore({ "posts.savedQueries": savedQueries }),
      ...(initialEntries ? { initialEntries } : {}),
    },
  );
  return { getList, user: userEvent.setup() };
}

const lastPostsFilter = (getList: ReturnType<typeof setup>["getList"]) =>
  getList.mock.calls.filter(([resource]) => resource === "posts").at(-1)?.[1].filter;

it("alwaysOn filters render inline, others as chips", async () => {
  setup();
  expect(await screen.findByText("첫 글")).toBeTruthy();

  expect(screen.getByRole("searchbox")).toBeTruthy();
  const status = screen.getByRole("button", { name: "상태" });
  const author = screen.getByRole("button", { name: "작성자" });
  expect(status.classList.contains("RaFilterChip")).toBe(true);
  expect(author.classList.contains("RaFilterChip")).toBe(true);
  // 칩을 열기 전에는 입력을 그리지 않고, react-admin의 필터 추가 메뉴도 없다.
  const toolbar = within(status.closest(".RaListToolbar") as HTMLElement);
  expect(toolbar.queryByRole("combobox", { hidden: true })).toBeNull();
  expect(screen.queryByRole("button", { name: "필터 추가" })).toBeNull();
  // 열 보기 버튼은 도구 줄의 오른쪽 끝이다.
  expect(toolbar.getAllByRole("button").at(-1)).toBe(toolbar.getByRole("button", { name: "열" }));
});

it("choosing a value in the chip popover sets the list filter", async () => {
  const error = vi.spyOn(console, "error");
  const { getList, user } = setup();
  await screen.findByText("첫 글");

  await user.click(screen.getByRole("button", { name: "상태" }));
  const popover = await screen.findByRole("dialog", { name: "상태" });
  await user.click(within(popover).getByRole("combobox", { name: "상태" }));
  await user.click(await screen.findByRole("option", { name: "게시됨" }));

  await waitFor(() => expect(lastPostsFilter(getList)).toEqual({ status: "published" }), {
    timeout: 3000,
  });
  await waitFor(() => expect(screen.queryByText("첫 글")).toBeNull());
  expect(screen.getByRole("button", { name: "상태: 게시됨" })).toBeTruthy();
  // 칩 입력이 늦게 등록되어도 alwaysOn 검색 입력을 렌더 중에 다시 그리지 않는다.
  expect(error.mock.calls.map((call) => String(call[0]))).not.toContainEqual(
    expect.stringContaining("Cannot update a component"),
  );
});

it("ReferenceInput chip searches remote options", async () => {
  const { getList, user } = setup();
  await screen.findByText("첫 글");
  expect(getList.mock.calls.some(([resource]) => resource === "users")).toBe(false);

  await user.click(screen.getByRole("button", { name: "작성자" }));
  const popover = await screen.findByRole("dialog", { name: "작성자" });
  await waitFor(() =>
    expect(getList).toHaveBeenCalledWith("users", expect.objectContaining({ filter: {} })),
  );
  await user.type(within(popover).getByRole("combobox", { name: "작성자" }), "영희");
  await waitFor(
    () =>
      expect(getList).toHaveBeenCalledWith(
        "users",
        expect.objectContaining({ filter: { q: "영희" } }),
      ),
    { timeout: 3000 },
  );
  await user.click(await screen.findByRole("option", { name: "이영희" }));

  await waitFor(() => expect(lastPostsFilter(getList)).toEqual({ authorId: 2 }), {
    timeout: 3000,
  });
  expect(await screen.findByRole("button", { name: "작성자: 이영희" })).toBeTruthy();
});

it("reopening a chip shows the current value; clearing removes it from filterValues", async () => {
  const filter = encodeURIComponent(JSON.stringify({ status: "published" }));
  const { getList, user } = setup({ initialEntries: [`/posts?filter=${filter}`] });
  expect(await screen.findByText("둘째 글")).toBeTruthy();
  expect(lastPostsFilter(getList)).toEqual({ status: "published" });

  const chip = screen.getByRole("button", { name: "상태: 게시됨" });
  await user.click(chip);
  const popover = await screen.findByRole("dialog", { name: "상태" });
  await waitFor(() =>
    expect(within(popover).getByRole("combobox", { name: "상태" }).textContent).toContain("게시됨"),
  );
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "상태" })).toBeNull());

  await user.click(screen.getByRole("button", { name: "상태 필터 제거" }));
  await waitFor(() => expect(lastPostsFilter(getList)).toEqual({}));
  expect(await screen.findByText("첫 글")).toBeTruthy();
  expect(screen.getByRole("button", { name: "상태" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "상태 필터 제거" })).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "상태" }));
});

it("saved queries remain reachable", async () => {
  const { getList, user } = setup({
    savedQueries: [
      {
        label: "게시한 글",
        value: {
          filter: { status: "published" },
          sort: { field: "id", order: "ASC" },
          perPage: 10,
          displayedFilters: {},
        },
      },
    ],
  });
  await screen.findByText("첫 글");

  // 저장한 검색 메뉴는 칩 줄의 마지막 칩 바로 뒤에 있다.
  const menu = screen.getByRole("button", { name: "저장한 검색" });
  const chips = screen.getAllByRole("button").filter((b) => b.classList.contains("RaFilterChip"));
  expect(chips.at(-1)?.compareDocumentPosition(menu)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(menu.closest(".RaFilterForm")).toBe(chips.at(-1)?.closest(".RaFilterForm"));

  await user.click(menu);
  await user.click(await screen.findByRole("menuitem", { name: "게시한 글", hidden: true }));
  await waitFor(() => expect(lastPostsFilter(getList)).toEqual({ status: "published" }));
  expect(await screen.findByRole("button", { name: "상태: 게시됨" })).toBeTruthy();

  // 적용한 저장 검색이 현재 검색이므로 이 메뉴에서 지울 수 있다.
  await user.click(screen.getByRole("button", { name: "저장한 검색" }));
  expect(
    await screen.findByRole("menuitem", { name: '검색 "게시한 글" 제거', hidden: true }),
  ).toBeTruthy();
});
