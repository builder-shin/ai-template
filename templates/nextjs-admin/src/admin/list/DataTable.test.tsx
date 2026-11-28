// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { createI18nProvider, renderAdmin } from "../../../scripts/test/admin-render";
import {
  DataTable,
  List,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  testDataProvider,
  useLocation,
  type I18nProvider,
} from "..";

afterEach(cleanup);

// resources.posts.* 키는 Task 13이 앱 카탈로그에 더한다. 여기서는 테스트가 직접 준다(F8).
const messages: Record<string, string> = {
  "resources.posts.name": "글",
  "resources.posts.fields.title": "제목",
  "resources.posts.fields.status": "상태",
};
const base = createI18nProvider();
const i18nProvider: I18nProvider = {
  ...base,
  translate: (key, options) => messages[key] ?? base.translate(key, options),
};

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

const rows = [
  { id: 1, title: "첫 글", status: "draft" },
  { id: 2, title: "둘째 글", status: "published" },
];

function setup(columns: ReactNode, list: { filterDefaultValues?: Record<string, unknown> } = {}) {
  const getList = vi.fn(async (_resource: string, params: { filter?: Record<string, unknown> }) =>
    params.filter && Object.keys(params.filter).length > 0
      ? { data: [], total: 0 }
      : { data: rows, total: rows.length },
  ) as never;
  renderAdmin(
    <ResourceDefinitionContextProvider
      definitions={{ posts: { name: "posts", hasEdit: true, hasShow: false } }}
    >
      <ResourceContextProvider value="posts">
        <List {...list}>
          <DataTable>{columns}</DataTable>
        </List>
        <Where />
      </ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    { dataProvider: testDataProvider({ getList }), i18nProvider, initialEntries: ["/posts"] },
  );
  return { getList: getList as ReturnType<typeof vi.fn>, user: userEvent.setup() };
}

it("DataTable.Col은 머리 칸과 값 칸을 그리고 정렬 머리를 누르면 ASC→DESC로 setSort한다", async () => {
  const { getList, user } = setup(
    <>
      <DataTable.Col source="title" />
      <DataTable.Col label="상태 값" render={(record) => `[${String(record.status)}]`} />
    </>,
  );

  expect(await screen.findByText("첫 글")).toBeTruthy();
  expect(screen.getByText("[draft]")).toBeTruthy();
  expect(screen.getByRole("columnheader", { name: "상태 값" })).toBeTruthy();
  const header = screen.getByRole("columnheader", { name: "제목" });
  expect(header.getAttribute("aria-sort")).toBeNull();

  await user.click(within(header).getByRole("button", { name: "제목" }));
  await waitFor(() =>
    expect(getList).toHaveBeenLastCalledWith(
      "posts",
      expect.objectContaining({ sort: { field: "title", order: "ASC" } }),
    ),
  );
  await waitFor(() => expect(header.getAttribute("aria-sort")).toBe("ascending"));

  await user.click(within(header).getByRole("button", { name: "제목" }));
  await waitFor(() =>
    expect(getList).toHaveBeenLastCalledWith(
      "posts",
      expect.objectContaining({ sort: { field: "title", order: "DESC" } }),
    ),
  );
  await waitFor(() => expect(header.getAttribute("aria-sort")).toBe("descending"));
});

it("disableSort 열은 정렬 버튼이 없다", async () => {
  setup(<DataTable.Col source="title" disableSort />);

  const header = await screen.findByRole("columnheader", { name: "제목" });
  expect(within(header).queryByRole("button")).toBeNull();
});

it("rowClick 기본값은 편집 화면으로 간다", async () => {
  const { user } = setup(<DataTable.Col source="title" />);

  await user.click(await screen.findByText("둘째 글"));

  await waitFor(() => expect(screen.getByTestId("where").textContent).toBe("/posts/2"));
});

it("행을 고르면 선택 툴바와 BulkDeleteButton이 보인다", async () => {
  const { user } = setup(<DataTable.Col source="title" />);

  const [first] = await screen.findAllByRole("checkbox", { name: "이 행 선택" });
  expect(screen.queryByText("1개 선택됨")).toBeNull();
  await user.click(first!);

  expect(await screen.findByText("1개 선택됨")).toBeTruthy();
  expect(screen.getByRole("button", { name: "삭제" })).toBeTruthy();
  expect(screen.getByTestId("where").textContent).toBe("/posts");
});

it("필터 때문에 결과가 없으면 생성 안내 대신 결과 없음과 필터 지우기를 보인다", async () => {
  const { user } = setup(<DataTable.Col source="title" />, { filterDefaultValues: { q: "없음" } });

  expect(await screen.findByText("현재 필터에 맞는 글이(가) 없습니다.")).toBeTruthy();
  expect(screen.queryByText("새로 추가하시겠습니까?")).toBeNull();

  await user.click(screen.getByRole("button", { name: "필터 지우기" }));
  expect(await screen.findByText("첫 글")).toBeTruthy();
});
