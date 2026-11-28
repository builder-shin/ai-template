// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { createI18nProvider, renderAdmin } from "../../../scripts/test/admin-render";
import {
  DataTable,
  List,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  SearchInput,
  testDataProvider,
  TextInput,
  type GetListParams,
  type I18nProvider,
} from "..";

afterEach(cleanup);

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

function setup(ui: ReactNode, rows = posts) {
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
    { dataProvider: testDataProvider({ getList }), i18nProvider },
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
  const { user } = setup(
    <List filters={[<SearchInput key="q" alwaysOn />, <TextInput key="title" source="title" />]}>
      {table}
    </List>,
  );

  await user.click(await screen.findByRole("button", { name: "필터 추가" }));
  await user.click(await screen.findByRole("menuitem", { name: "제목", hidden: true }));
  expect(await screen.findByRole("textbox", { name: "제목" })).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "이 필터 제거" }));
  await waitFor(() => expect(screen.queryByRole("textbox", { name: "제목" })).toBeNull());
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
