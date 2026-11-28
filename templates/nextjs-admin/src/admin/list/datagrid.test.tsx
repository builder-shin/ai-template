// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement, ReactNode } from "react";
import { memoryDataProvider, renderAdmin } from "../../../scripts/test/admin-render";
import {
  Datagrid,
  DatagridConfigurable,
  DatagridInput,
  InspectorButton,
  List,
  memoryStore,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  SelectColumnsButton,
  SimpleForm,
  TextField,
  TopToolbar,
  WrapperField,
  type DataProvider,
} from "..";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const rows = [
  { id: 1, title: "첫 글", author: "Alice", views: 3 },
  { id: 2, title: "둘째 글", author: "Bob", views: 9 },
];

function setup(table: ReactNode, actions?: ReactElement) {
  const dataProvider: DataProvider = memoryDataProvider({ posts: rows });
  const getList = vi.spyOn(dataProvider, "getList");
  const store = memoryStore();
  renderAdmin(
    <ResourceDefinitionContextProvider definitions={{ posts: { name: "posts" } }}>
      <ResourceContextProvider value="posts">
        <List {...(actions ? { actions } : {})}>{table}</List>
      </ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    { dataProvider, store },
  );
  return { getList, store, user: userEvent.setup() };
}

const headers = () => screen.getAllByRole("columnheader").map((cell) => cell.textContent);
const lastSort = (getList: ReturnType<typeof vi.spyOn>) =>
  (getList.mock.lastCall?.[1] as { sort: unknown }).sort;

it("Datagrid는 필드 자식의 label·sortable로 머리 칸을 만들고 정렬한다", async () => {
  const { getList, user } = setup(
    <Datagrid bulkActionButtons={false}>
      <TextField source="title" />
      {null}
      {false}
      <TextField source="author" label="쓴 사람" />
      <WrapperField label="조회" sortBy="views">
        <TextField source="views" />
      </WrapperField>
    </Datagrid>,
  );

  expect(await screen.findByText("첫 글")).toBeTruthy();
  expect(headers()).toEqual(["제목", "쓴 사람", "조회"]);
  expect(screen.getByText("Alice")).toBeTruthy();

  const title = screen.getByRole("columnheader", { name: "제목" });
  await user.click(within(title).getByRole("button", { name: "제목" }));
  await waitFor(() => expect(lastSort(getList)).toEqual({ field: "title", order: "ASC" }));
  await waitFor(() => expect(title.getAttribute("aria-sort")).toBe("ascending"));

  // sortBy가 있으면 그 필드로 정렬한다.
  const views = screen.getByRole("columnheader", { name: "조회" });
  await user.click(within(views).getByRole("button", { name: "조회" }));
  await waitFor(() => expect(lastSort(getList)).toEqual({ field: "views", order: "ASC" }));
  await waitFor(() => expect(views.getAttribute("aria-sort")).toBe("ascending"));
});

it("Datagrid의 sortable={false} 필드는 정렬 버튼이 없다", async () => {
  setup(
    <Datagrid bulkActionButtons={false}>
      <TextField source="title" sortable={false} />
      <TextField source="author" />
    </Datagrid>,
  );

  const title = await screen.findByRole("columnheader", { name: "제목" });
  expect(within(title).queryByRole("button")).toBeNull();
  const author = screen.getAllByRole("columnheader")[1]!;
  expect(within(author).getByRole("button")).toBeTruthy();
});

it("SelectColumnsButton에서 열을 끄면 DatagridConfigurable에서 사라진다", async () => {
  const { store, user } = setup(
    <DatagridConfigurable bulkActionButtons={false} omit={["views"]}>
      <TextField source="title" />
      <TextField source="author" />
      <TextField source="views" />
    </DatagridConfigurable>,
    <TopToolbar>
      <SelectColumnsButton />
    </TopToolbar>,
  );

  await screen.findByText("첫 글");
  expect(headers()).toEqual(["제목", "Author"]);
  await user.click(screen.getByRole("button", { name: "열" }));
  const author = await screen.findByRole("checkbox", { name: "Author", hidden: true });
  expect((author as HTMLInputElement).checked).toBe(true);
  // Astryx 체크박스의 pointerup은 jsdom에서 매우 느리다. 클릭만 보낸다.
  fireEvent.click(author);

  await waitFor(() => expect(headers()).toEqual(["제목"]));
  expect(screen.queryByText("Alice")).toBeNull();
  // react-admin과 같은 키다.
  expect(store.getItem("preferences.posts.datagrid.columns")).toEqual(["0"]);
  expect(store.getItem("preferences.posts.datagrid.omit")).toEqual(["views"]);

  fireEvent.click(screen.getByRole("checkbox", { name: "Views", hidden: true }));
  await waitFor(() => expect(headers()).toEqual(["제목", "Views"]));
});

it("DatagridInput은 고른 행 id를 값으로 저장한다", async () => {
  const onSubmit = vi.fn();
  renderAdmin(
    <ResourceContextProvider value="posts">
      <SimpleForm record={{ id: 1, tag_ids: [1] }} onSubmit={onSubmit}>
        <DatagridInput
          source="tag_ids"
          choices={[
            { id: 1, name: "기술" },
            { id: 2, name: "여행" },
            { id: 3, name: "음식" },
          ]}
        >
          <TextField source="name" />
        </DatagridInput>
      </SimpleForm>
    </ResourceContextProvider>,
  );

  const boxes = await screen.findAllByRole("checkbox", { name: "이 행 선택" });
  expect(boxes.map((box) => (box as HTMLInputElement).checked)).toEqual([true, false, false]);
  fireEvent.click(boxes[2]!);
  await waitFor(() => expect((boxes[2] as HTMLInputElement).checked).toBe(true));
  fireEvent.click(boxes[0]!);
  await waitFor(() => expect((boxes[0] as HTMLInputElement).checked).toBe(false));

  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  await waitFor(() => expect(onSubmit).toHaveBeenCalled());
  expect(onSubmit.mock.calls[0]![0]).toEqual(expect.objectContaining({ tag_ids: [3] }));
});

it("DatagridConfigurable의 편집 버튼 이름은 데이터 그리드 영역 이름이다", async () => {
  const { user } = setup(
    <DatagridConfigurable bulkActionButtons={false}>
      <TextField source="title" />
    </DatagridConfigurable>,
    <TopToolbar>
      <InspectorButton />
    </TopToolbar>,
  );
  await screen.findByText("첫 글");
  await user.click(screen.getByRole("button", { name: "이 페이지 설정" }));
  expect(
    await screen.findByRole("button", { name: "사용자 지정 (글 데이터 그리드)" }),
  ).toBeTruthy();
});
