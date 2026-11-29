// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import type { ReactNode } from "react";
import { createI18nProvider, renderAdmin } from "../../../scripts/test/admin-render";
import {
  BulkActionsToolbar,
  DataTable,
  DataTableBody,
  List,
  memoryStore,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  testDataProvider,
  useLocation,
  useRecordContext,
  type DataTableBodyProps,
  type DataTableHeadProps,
  type DataTableProps,
  type DataTableRowProps,
  type I18nProvider,
  type Store,
} from "..";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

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
  { id: 1, title: "첫 글", status: "draft", views: 1234.5 },
  { id: 2, title: "둘째 글", status: "published", views: 2000 },
];

function setup(
  columns: ReactNode,
  list: { filterDefaultValues?: Record<string, unknown> } = {},
  table: Omit<DataTableProps, "children"> = {},
  options: { store?: Store; pending?: boolean; total?: number } = {},
) {
  const getList = vi.fn(async (_resource: string, params: { filter?: Record<string, unknown> }) =>
    options.pending
      ? new Promise(() => {})
      : params.filter && Object.keys(params.filter).length > 0
        ? { data: [], total: 0 }
        : { data: rows, total: options.total ?? rows.length },
  ) as never;
  renderAdmin(
    <ResourceDefinitionContextProvider
      definitions={{ posts: { name: "posts", hasEdit: true, hasShow: false } }}
    >
      <ResourceContextProvider value="posts">
        <List {...list}>
          <DataTable {...table}>{columns}</DataTable>
        </List>
        <Where />
      </ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    {
      dataProvider: testDataProvider({ getList }),
      i18nProvider,
      initialEntries: ["/posts"],
      ...(options.store ? { store: options.store } : {}),
    },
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

// 같은 줄의 칸들이다. 머리 줄은 columnheader, 몸통 줄은 cell이다.
const bodyRow = (text: string) => screen.getByText(text).closest("tr") as HTMLElement;
const cellOf = (row: HTMLElement, index: number) => within(row).getAllByRole("cell")[index]!;

it("NumberCol은 숫자를 오른쪽 정렬로 서식한다", async () => {
  setup(
    <>
      <DataTable.Col source="title" />
      <DataTable.NumberCol source="views" options={{ minimumFractionDigits: 2 }} />
      <DataTable.Col source="status" align="right" />
    </>,
    {},
    { bulkActionButtons: false },
  );

  await screen.findByText("첫 글");
  const row = bodyRow("첫 글");
  expect(cellOf(row, 1).textContent).toBe("1,234.50");
  const inner = (index: number) => (cellOf(row, index).firstElementChild as HTMLElement).className;
  expect(inner(1)).toBe(inner(2));
  expect(inner(1)).not.toBe(inner(0));
});

function PostPanel() {
  const record = useRecordContext();
  return <p>본문 {String(record?.title)}</p>;
}

it("expand 행은 펼침 버튼으로 열고 닫으며 expandSingle이면 하나만 열린다", async () => {
  const { user } = setup(<DataTable.Col source="title" />, {}, { expand: <PostPanel /> });

  const expandButton = (title: string) =>
    within(bodyRow(title)).getByRole("button", { name: /펼치기|닫기/ });
  await screen.findByText("첫 글");
  expect(screen.queryByText("본문 첫 글")).toBeNull();
  expect(expandButton("첫 글").getAttribute("aria-expanded")).toBe("false");

  await user.click(expandButton("첫 글"));
  expect(await screen.findByText("본문 첫 글")).toBeTruthy();
  expect(expandButton("첫 글").getAttribute("aria-label")).toBe("닫기");
  expect(expandButton("첫 글").getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByTestId("where").textContent).toBe("/posts");
  await user.click(expandButton("둘째 글"));
  expect(await screen.findByText("본문 둘째 글")).toBeTruthy();
  expect(screen.getByText("본문 첫 글")).toBeTruthy();

  await user.click(expandButton("첫 글"));
  await waitFor(() => expect(screen.queryByText("본문 첫 글")).toBeNull());
  cleanup();

  const single = setup(
    <DataTable.Col source="title" />,
    {},
    { expand: <PostPanel />, expandSingle: true },
  );
  await screen.findByText("첫 글");
  await single.user.click(expandButton("첫 글"));
  expect(await screen.findByText("본문 첫 글")).toBeTruthy();
  await single.user.click(expandButton("둘째 글"));
  expect(await screen.findByText("본문 둘째 글")).toBeTruthy();
  expect(screen.queryByText("본문 첫 글")).toBeNull();
});

it("isRowExpandable이 거짓인 행은 펼침 버튼이 없다", async () => {
  setup(
    <DataTable.Col source="title" />,
    {},
    { expand: <PostPanel />, isRowExpandable: (record) => record.id === 1 },
  );

  await screen.findByText("첫 글");
  expect(within(bodyRow("첫 글")).getByRole("button", { name: "펼치기" })).toBeTruthy();
  expect(within(bodyRow("둘째 글")).queryByRole("button", { name: "펼치기" })).toBeNull();
});

it("행 선택은 체크박스로만 바뀌고 칸을 눌러도 rowClick만 돈다", async () => {
  const { user } = setup(<DataTable.Col source="title" />);

  await screen.findByText("첫 글");
  const checkbox = within(bodyRow("첫 글")).getByRole("checkbox", { name: "이 행 선택" });
  await user.click(checkbox);
  expect(await screen.findByText("1개 선택됨")).toBeTruthy();
  expect(screen.getByTestId("where").textContent).toBe("/posts");

  await user.click(checkbox.closest("td")!);
  await waitFor(() => expect(screen.getByTestId("where").textContent).toBe("/posts/1"));
});

it("머리 체크박스는 이 쪽의 선택 가능한 행만 고른다", async () => {
  // 다른 쪽에서 고른 99는 이 쪽을 고르거나 풀어도 남는다.
  const store = memoryStore({ "posts.selectedIds": [99] });
  const { user } = setup(
    <DataTable.Col source="title" />,
    {},
    { isRowSelectable: (record) => record.id !== 2 },
    { store },
  );

  const selectAll = await screen.findByRole("checkbox", { name: "모두 선택" });
  expect(await screen.findByText("1개 선택됨")).toBeTruthy();
  await user.click(selectAll);
  expect(await screen.findByText("2개 선택됨")).toBeTruthy();
  expect(store.getItem("posts.selectedIds")).toEqual([99, 1]);
  expect((selectAll as HTMLInputElement).checked).toBe(true);

  await user.click(selectAll);
  await waitFor(() => expect(store.getItem("posts.selectedIds")).toEqual([99]));
});

it("로딩 Skeleton 열 수는 Fragment 안의 열까지 센다", async () => {
  vi.useFakeTimers();
  setup(
    <>
      <DataTable.Col source="title" />
      <>
        <DataTable.Col source="status" />
        <DataTable.Col source="views" />
      </>
    </>,
    {},
    {},
    { pending: true },
  );

  // react-admin처럼 1초가 지난 뒤에 보인다. 선택 칸 하나와 열 셋이다.
  await act(() => vi.advanceTimersByTimeAsync(900));
  expect(screen.queryAllByRole("row")).toHaveLength(0);
  await act(() => vi.advanceTimersByTimeAsync(200));
  const rowsShown = screen.getAllByRole("row");
  expect(within(rowsShown[0]!).getAllByRole("columnheader")).toHaveLength(4);
  expect(within(rowsShown[1]!).getAllByRole("cell")).toHaveLength(4);
});

it("Fragment 안의 열도 데이터 행에 그리고 React 키가 겹치지 않는다", async () => {
  const consoleError = vi.spyOn(console, "error");
  setup(
    <>
      <DataTable.Col source="title" />
      <>
        <DataTable.Col source="status" />
        <DataTable.Col source="views" />
      </>
    </>,
    {},
    { bulkActionButtons: false },
  );

  await screen.findByText("첫 글");
  expect(screen.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual([
    "제목",
    "상태",
    "Views",
  ]);
  expect(within(bodyRow("첫 글")).getAllByRole("cell")).toHaveLength(3);
  const keyErrors = consoleError.mock.calls.filter((call) =>
    call.some((arg) => String(arg).includes("same key")),
  );
  expect(keyErrors).toEqual([]);
});

it("BulkActionsToolbar는 기본으로 SelectAllButton을 두고 selectAllButton={false}면 없다", async () => {
  const { user } = setup(<DataTable.Col source="title" />, {}, {}, { total: 5 });

  await user.click(await screen.findByRole("checkbox", { name: "모두 선택" }));
  expect(await screen.findByText("2개 선택됨")).toBeTruthy();
  expect(screen.getByRole("button", { name: "모두 선택" })).toBeTruthy();
  cleanup();

  const other = setup(
    <DataTable.Col source="title" />,
    {},
    { bulkActionsToolbar: <BulkActionsToolbar selectAllButton={false} /> },
    { total: 5 },
  );
  await other.user.click(await screen.findByRole("checkbox", { name: "모두 선택" }));
  expect(await screen.findByText("2개 선택됨")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "모두 선택" })).toBeNull();
});

function MyRow({ children }: DataTableRowProps) {
  const record = useRecordContext();
  return <TableRow data-testid={`my-row-${String(record?.id)}`}>{children}</TableRow>;
}
function MyBody(props: DataTableBodyProps) {
  return <DataTableBody {...props} row={MyRow} />;
}
function MyHead({ children }: DataTableHeadProps) {
  return (
    <TableHeader>
      <TableRow isHeaderRow>
        <TableHeaderCell>머리</TableHeaderCell>
        {children}
      </TableRow>
    </TableHeader>
  );
}

it("body·head·row props로 부품을 바꿀 수 있다", async () => {
  setup(
    <DataTable.Col source="title" />,
    {},
    { body: MyBody, head: MyHead, bulkActionButtons: false },
  );

  expect(await screen.findByTestId("my-row-1")).toBeTruthy();
  expect(screen.getByTestId("my-row-2").textContent).toBe("둘째 글");
  expect(screen.getByRole("columnheader", { name: "머리" })).toBeTruthy();
  expect(screen.getByRole("columnheader", { name: "제목" })).toBeTruthy();
});
