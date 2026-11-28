// @vitest-environment jsdom
// Task 3 버튼의 react-admin 5.15.7 문서 첫 Usage 예제다(D4).
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { memoryDataProvider, renderAdminApp } from "../../../scripts/test/admin-render";
import {
  BulkDeleteButton,
  CloneButton,
  CreateButton,
  DataTable,
  ExportButton,
  List,
  Resource,
  SelectAllButton,
  SortButton,
  TextField,
  TopToolbar,
} from "..";

afterEach(cleanup);

const db = () => ({
  posts: [
    { id: 1, title: "Hello", reference: "B", sales: 3, stock: 9 },
    { id: 2, title: "World", reference: "A", sales: 1, stock: 2 },
    { id: 3, title: "Again", reference: "C", sales: 2, stock: 5 },
  ],
});

it("CloneButton 문서 예제: 목록 안의 복제 버튼이 생성 화면으로 간다", async () => {
  const PostList = () => (
    <List>
      <TextField source="title" />
      <CloneButton />
    </List>
  );
  renderAdminApp(<Resource name="posts" list={PostList} create={() => <p>posts create</p>} />, {
    dataProvider: memoryDataProvider(db()),
  });
  const user = userEvent.setup();

  await user.click(await screen.findByRole("link", { name: "복제" }));
  expect(await screen.findByText("posts create")).toBeTruthy();
});

it("SelectAllButton 문서 예제: 쪽을 넘어 모든 레코드를 고른다", async () => {
  // BulkActionsToolbar(Task 15)가 아직 없어 DataTable bulkActionButtons에 둔다.
  const PostSelectAllButton = () => (
    <SelectAllButton label="Select all records" queryOptions={{ meta: { foo: "bar" } }} />
  );
  const PostList = () => (
    <List perPage={2}>
      <DataTable
        bulkActionButtons={
          <>
            <PostSelectAllButton />
            <BulkDeleteButton />
          </>
        }
      >
        <DataTable.Col source="title" />
      </DataTable>
    </List>
  );
  const dataProvider = memoryDataProvider(db());
  const getList = vi.spyOn(dataProvider, "getList");
  renderAdminApp(<Resource name="posts" list={PostList} />, { dataProvider });
  const user = userEvent.setup();

  await user.click(await screen.findByRole("checkbox", { name: "모두 선택" }));
  await user.click(await screen.findByRole("button", { name: "Select all records" }));

  expect(await screen.findByText("3개 선택됨")).toBeTruthy();
  expect(getList).toHaveBeenLastCalledWith(
    "posts",
    expect.objectContaining({ pagination: { page: 1, perPage: 250 }, meta: { foo: "bar" } }),
  );
});

it("SortButton 문서 예제: 목록 actions의 정렬 버튼이 목록을 다시 정렬한다", async () => {
  const ListActions = () => (
    <TopToolbar>
      <SortButton fields={["reference", "sales", "stock"]} />
      <CreateButton />
      <ExportButton />
    </TopToolbar>
  );
  const PostList = () => (
    <List actions={<ListActions />}>
      <DataTable>
        <DataTable.Col source="title" />
      </DataTable>
    </List>
  );
  renderAdminApp(<Resource name="posts" list={PostList} create={() => null} />, {
    dataProvider: memoryDataProvider(db()),
  });
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "id 오름차순 정렬" }));
  await user.click(await screen.findByRole("menuitemradio", { name: "Reference 오름차순" }));

  await waitFor(() =>
    expect(screen.getAllByRole("row").map((row) => row.textContent)).toEqual([
      expect.anything(),
      expect.stringContaining("World"),
      expect.stringContaining("Hello"),
      expect.stringContaining("Again"),
    ]),
  );
});
