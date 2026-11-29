// @vitest-environment jsdom
// DataTable 부품의 react-admin 5.15.7 문서(DataTable.md body·head) 예제다(D4).
// MUI TableRow·TableHead·TableCell은 Astryx Table 부품으로, sx는 className으로 바꿨다.
import { afterEach, expect, it } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { memoryDataProvider, renderAdminApp } from "../../../../scripts/test/admin-render";
import {
  DataTable,
  DataTableBody,
  List,
  Resource,
  SelectPageCheckbox,
  SelectRowCheckbox,
  useRecordContext,
  type DataTableBodyProps,
  type DataTableHeadProps,
  type DataTableProps,
  type DataTableRowProps,
} from "../..";

afterEach(cleanup);

const posts = [
  { id: 1, title: "Hello", author: "Alice", year: 2025 },
  { id: 2, title: "World", author: "Bob", year: 2026 },
  { id: 3, title: "Again", author: "Carol", year: 2026 },
];

function renderPosts(list: () => ReactNode) {
  return renderAdminApp(<Resource name="posts" list={list} edit={() => null} />, {
    dataProvider: memoryDataProvider({ posts }),
    path: "/posts",
  });
}

// 문서의 body 예제: 홀수 행에만 배경을 주는 행과 그 행을 쓰는 몸통.
const MyDataTableRow = ({ children }: DataTableRowProps) => {
  const record = useRecordContext();
  return record ? (
    <TableRow className="odd-row-striped">
      <TableCell>
        <SelectRowCheckbox />
      </TableCell>
      {children}
    </TableRow>
  ) : null;
};
const MyDataTableBody = (props: DataTableBodyProps) => (
  <DataTableBody {...props} row={MyDataTableRow} />
);
const MyDataTable = (props: DataTableProps) => <DataTable {...props} body={MyDataTableBody} />;

const StripedPostList = () => (
  <List>
    <MyDataTable>
      <DataTable.Col source="title" />
    </MyDataTable>
  </List>
);

it("DataTableBody 문서 예제: body로 준 몸통이 행마다 사용자 행을 그린다", async () => {
  renderPosts(StripedPostList);

  expect(await screen.findByText("World")).toBeTruthy();
  const rows = document.querySelectorAll("tr.odd-row-striped");
  expect([...rows].map((row) => row.lastElementChild?.textContent)).toEqual([
    "Hello",
    "World",
    "Again",
  ]);
});

it("DataTableRow 문서 예제: 사용자 행의 SelectRowCheckbox로 행을 고른다", async () => {
  renderPosts(StripedPostList);
  const user = userEvent.setup();

  const row = (await screen.findByText("World")).closest("tr")!;
  await user.click(within(row).getByRole("checkbox", { name: "이 행 선택" }));

  expect(await screen.findByText("1개 선택됨")).toBeTruthy();
});

// 문서의 head 예제: 열을 묶는 머리 줄을 하나 더 둔다.
const MyDataTableHead = ({ children }: DataTableHeadProps) => (
  <TableHeader>
    <TableRow isHeaderRow>
      <TableHeaderCell></TableHeaderCell>
      {/* Astryx TableHeaderCell에는 colSpan이 없어 머리 줄의 TableCell로 묶는다. */}
      <TableCell colSpan={2}>Main info</TableCell>
      <TableCell colSpan={2}>Misc info</TableCell>
    </TableRow>
    <TableRow isHeaderRow>
      <TableHeaderCell>
        <SelectPageCheckbox />
      </TableHeaderCell>
      {children}
    </TableRow>
  </TableHeader>
);

it("DataTableHead 문서 예제: 묶음 머리 줄과 열 머리 줄을 그리고 이 쪽을 모두 고른다", async () => {
  const PostList = () => (
    <List>
      <DataTable head={MyDataTableHead}>
        <DataTable.Col source="id" />
        <DataTable.Col source="title" />
        <DataTable.Col source="author" />
        <DataTable.Col source="year" />
      </DataTable>
    </List>
  );
  renderPosts(PostList);
  const user = userEvent.setup();

  expect(await screen.findByText("World")).toBeTruthy();
  expect(screen.getByText("Main info").closest("td")?.colSpan).toBe(2);
  expect(screen.getByText("Misc info").closest("td")?.colSpan).toBe(2);
  await user.click(screen.getByRole("checkbox", { name: "모두 선택" }));
  expect(await screen.findByText("3개 선택됨")).toBeTruthy();
});
