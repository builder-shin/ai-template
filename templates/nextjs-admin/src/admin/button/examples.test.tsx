// @vitest-environment jsdom
// Task 3·4 버튼의 react-admin 5.15.7 문서 첫 Usage 예제다(D4).
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { memoryDataProvider, renderAdminApp } from "../../../scripts/test/admin-render";
import {
  BulkDeleteButton,
  BulkExportButton,
  BulkUpdateButton,
  CloneButton,
  CreateButton,
  DataTable,
  Edit,
  ExportButton,
  List,
  Resource,
  SelectAllButton,
  SimpleForm,
  SortButton,
  TextField,
  TextInput,
  TopToolbar,
  UpdateButton,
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

/** 행 하나를 골라 선택 도구 모음을 돌려준다. */
async function selectFirstRow(user: ReturnType<typeof userEvent.setup>) {
  const [first] = await screen.findAllByRole("checkbox", { name: "이 행 선택" });
  await user.click(first!);
  // 이름으로 찾는 role 질의는 전체 Admin에서 느려서 개수 문구에서 도구 모음으로 올라간다.
  const toolbar = (await screen.findByText("1개 선택됨")).closest<HTMLElement>('[role="toolbar"]');
  expect(toolbar).not.toBeNull();
  return toolbar!;
}

it("BulkExportButton 문서 예제: 고른 행만 내보낸다", async () => {
  const PostBulkActionButtons = () => (
    <>
      <BulkExportButton />
      <BulkDeleteButton />
    </>
  );
  // 기본 exporter는 CSV 파일을 내려받아 jsdom에서 확인할 수 없다. List exporter로 받는다.
  const exporter = vi.fn();
  const PostList = () => (
    <List exporter={exporter}>
      <DataTable bulkActionButtons={<PostBulkActionButtons />}>
        <DataTable.Col source="title" />
      </DataTable>
    </List>
  );
  renderAdminApp(<Resource name="posts" list={PostList} />, {
    dataProvider: memoryDataProvider(db()),
  });
  const user = userEvent.setup();

  const toolbar = await selectFirstRow(user);
  await user.click(within(toolbar).getByRole("button", { name: "내보내기" }));
  await waitFor(() => expect(exporter).toHaveBeenCalledTimes(1));
  expect(exporter.mock.calls[0]![0]).toEqual([expect.objectContaining({ id: 1, title: "Hello" })]);
});

it("BulkUpdateButton 문서 예제: 고른 행을 수정하고 선택을 푼다", async () => {
  const PostBulkActionButtons = () => (
    <>
      <BulkExportButton />
      <BulkUpdateButton data={{ published_at: new Date() }} />
      <BulkDeleteButton />
    </>
  );
  const PostList = () => (
    <List>
      <DataTable bulkActionButtons={<PostBulkActionButtons />}>
        <DataTable.Col source="title" />
      </DataTable>
    </List>
  );
  const dataProvider = memoryDataProvider(db());
  const updateMany = vi.spyOn(dataProvider, "updateMany");
  renderAdminApp(<Resource name="posts" list={PostList} />, { dataProvider });
  const user = userEvent.setup();

  const toolbar = await selectFirstRow(user);
  await user.click(within(toolbar).getByRole("button", { name: "수정" }));
  // undoable이라 알림과 선택 풀기가 먼저 오고, updateMany는 알림이 끝난 뒤 불린다.
  await waitFor(() => expect(screen.queryByText("1개 선택됨")).toBeNull());
  expect((await screen.findAllByText("1개 항목을 수정했습니다")).length).toBeGreaterThan(0);
  expect(updateMany).not.toHaveBeenCalled();
});

it("UpdateButton 문서 예제: 수정 화면 actions의 버튼이 조회수를 되돌린다", async () => {
  const PostEditActions = () => (
    <TopToolbar>
      <UpdateButton label="Reset views" data={{ views: 0 }} />
    </TopToolbar>
  );
  const PostEdit = () => (
    <Edit actions={<PostEditActions />}>
      <SimpleForm>
        <TextInput source="title" />
        <TextInput source="body" />
      </SimpleForm>
    </Edit>
  );
  renderAdminApp(<Resource name="posts" edit={PostEdit} />, {
    dataProvider: memoryDataProvider(db()),
    path: "/posts/1",
  });
  const user = userEvent.setup();

  expect(await screen.findByDisplayValue("Hello")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Reset views" }));
  expect((await screen.findAllByText("1개 항목을 수정했습니다")).length).toBeGreaterThan(0);
  expect(screen.getByRole("button", { name: "되돌리기", hidden: true })).toBeTruthy();
});
