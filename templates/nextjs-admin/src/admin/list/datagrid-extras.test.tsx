// @vitest-environment jsdom
// Task 17 리뷰 m5: Datagrid의 정적 값·사용자 슬롯·optimized·문맥 훅·DatagridInput 필터와 오류.
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { memoryDataProvider, renderAdmin } from "../../../scripts/test/admin-render";
import {
  Datagrid,
  DatagridBody,
  DatagridHeader,
  DatagridInput,
  DatagridRow,
  List,
  NumberField,
  ReferenceOneField,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  SearchInput,
  SimpleForm,
  TextField,
  useDatagridContext,
  useRecordContext,
  type DataProvider,
  type DatagridRowProps,
} from "..";
import { fieldToColumnProps } from "./datagrid/DatagridParts";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const rows = [
  { id: 1, title: "첫 글", views: 3 },
  { id: 2, title: "둘째 글", views: 9 },
];

function setup(table: ReactNode, dataProvider: DataProvider = memoryDataProvider({ posts: rows })) {
  renderAdmin(
    <ResourceDefinitionContextProvider definitions={{ posts: { name: "posts" } }}>
      <ResourceContextProvider value="posts">
        <List>{table}</List>
      </ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    { dataProvider },
  );
}

it("필드 부품의 정적 textAlign·sortable도 열 props가 된다", () => {
  expect(fieldToColumnProps(<NumberField source="views" />)).toMatchObject({
    align: "right",
    disableSort: false,
  });
  const reference = <ReferenceOneField reference="details" target="post_id" />;
  expect(fieldToColumnProps(reference)).toMatchObject({ disableSort: true });
  // 요소의 props가 정적 값보다 먼저다.
  expect(fieldToColumnProps(<NumberField source="views" textAlign="left" />).align).toBe("left");
});

it("header·body·row 요소를 주면 그 요소로 그린다", async () => {
  // react-admin처럼 몸통이 행 className을 정하므로 표시는 사용자 행 부품이 더한다.
  const MyRow = (props: DatagridRowProps) => (
    <DatagridRow {...props} className={`${props.className} my-row`} />
  );
  setup(
    <Datagrid
      bulkActionButtons={false}
      header={<DatagridHeader className="my-head" />}
      body={<DatagridBody className="my-body" row={<MyRow />} />}
    >
      <TextField source="title" />
    </Datagrid>,
  );
  expect(await screen.findByText("첫 글")).toBeTruthy();
  expect(document.querySelector("thead .my-head, .my-head")).toBeTruthy();
  expect(document.querySelector("tbody.my-body, .my-body")).toBeTruthy();
  expect(document.querySelectorAll("tr.my-row")).toHaveLength(2);
});

it("optimized면 react-admin areEqual처럼 다시 그릴 때 열이 새로 만들어져도 행을 다시 그리지 않는다", async () => {
  const renders = { optimized: 0, plain: 0 };
  const Counted = ({ kind }: { label?: string; kind: keyof typeof renders }) => {
    renders[kind] += 1;
    return <>{useRecordContext()?.title as string}</>;
  };
  const Table = ({ optimized }: { optimized: boolean }) => {
    const [count, setCount] = useState(0);
    const kind = optimized ? "optimized" : "plain";
    return (
      <>
        <button type="button" onClick={() => setCount(count + 1)}>
          {`${kind} 다시 그리기`}
        </button>
        <Datagrid bulkActionButtons={false} optimized={optimized}>
          <Counted label="제목" kind={kind} />
        </Datagrid>
      </>
    );
  };
  setup(
    <>
      <Table optimized />
      <Table optimized={false} />
    </>,
  );
  await waitFor(() => expect(screen.getAllByText("첫 글")).toHaveLength(2));
  const before = { ...renders };

  fireEvent.click(screen.getByRole("button", { name: "optimized 다시 그리기" }));
  fireEvent.click(screen.getByRole("button", { name: "plain 다시 그리기" }));

  await waitFor(() => expect(renders.plain).toBeGreaterThan(before.plain));
  expect(renders.optimized).toBe(before.optimized);
});

it("useDatagridContext는 Datagrid의 isRowSelectable·expandSingle을 돌려준다", async () => {
  const seen: { selectable: boolean | undefined; expandSingle: boolean | undefined }[] = [];
  const Probe = (_: { label?: string }) => {
    const context = useDatagridContext();
    const record = useRecordContext();
    seen.push({
      selectable: record ? context.isRowSelectable?.(record) : undefined,
      expandSingle: context.expandSingle,
    });
    return null;
  };
  setup(
    <Datagrid isRowSelectable={(record) => record.id === 1} expandSingle expand={<p>펼침</p>}>
      <Probe label="검사" />
    </Datagrid>,
  );
  await waitFor(() => expect(seen.some((item) => item.selectable === true)).toBe(true));
  expect(seen.some((item) => item.selectable === false)).toBe(true);
  expect(seen.every((item) => item.expandSingle === true)).toBe(true);
});

it("DatagridInput filters는 필터 폼을 보이고 오류가 있으면 표 대신 오류를 보인다", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const choices = [
    { id: 1, name: "기술" },
    { id: 2, name: "여행" },
  ];
  const { rerender } = renderAdmin(
    <ResourceContextProvider value="posts">
      <SimpleForm record={{ id: 1, tag_ids: [] }}>
        <DatagridInput
          source="tag_ids"
          choices={choices}
          filters={[<SearchInput key="q" source="q" alwaysOn />]}
        >
          <TextField source="name" />
        </DatagridInput>
      </SimpleForm>
    </ResourceContextProvider>,
  );
  expect(await screen.findByRole("searchbox")).toBeTruthy();
  expect(screen.getByText("기술")).toBeTruthy();

  rerender(<></>);
  cleanup();
  renderAdmin(
    <ResourceContextProvider value="posts">
      <SimpleForm record={{ id: 1, tag_ids: [] }}>
        <DatagridInput source="tag_ids" choices={choices} validate={() => "고르세요"}>
          <TextField source="name" />
        </DatagridInput>
      </SimpleForm>
    </ResourceContextProvider>,
  );
  expect(await screen.findByText("여행")).toBeTruthy();
  fireEvent.click(screen.getAllByRole("checkbox", { name: "이 행 선택" })[0]!);
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  expect(await screen.findByText("고르세요")).toBeTruthy();
  expect(screen.queryByText("여행")).toBeNull();
});
