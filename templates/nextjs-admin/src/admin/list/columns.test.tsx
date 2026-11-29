// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import userEvent from "@testing-library/user-event";
import {
  createI18nProvider,
  memoryDataProvider,
  renderAdmin,
} from "../../../scripts/test/admin-render";
import { moveRank } from "./datatable/ColumnsSelector";
import {
  ColumnsButton,
  DataTable,
  List,
  memoryStore,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  TopToolbar,
} from "..";

afterEach(cleanup);

const rows = [
  { id: 1, title: "첫 글", author: "Alice" },
  { id: 2, title: "둘째 글", author: "Bob" },
];

const defaultColumns = (
  <>
    <DataTable.Col source="id" />
    <DataTable.Col source="title" />
    <DataTable.Col source="author" />
  </>
);

function setup(
  columns: ReactNode = defaultColumns,
  { actions = <ColumnsButton />, i18nProvider = createI18nProvider() } = {},
) {
  const store = memoryStore();
  renderAdmin(
    <ResourceDefinitionContextProvider definitions={{ posts: { name: "posts" } }}>
      <ResourceContextProvider value="posts">
        <List actions={<TopToolbar>{actions}</TopToolbar>}>
          <DataTable bulkActionButtons={false}>{columns}</DataTable>
        </List>
      </ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    { dataProvider: memoryDataProvider({ posts: rows }), store, i18nProvider },
  );
  return { store, user: userEvent.setup() };
}

const headers = () => screen.getAllByRole("columnheader").map((cell) => cell.textContent);

async function openSelector(user: ReturnType<typeof userEvent.setup>, index = 0) {
  await screen.findByText("첫 글");
  await user.click(screen.getAllByRole("button", { name: "열" })[index]!);
  return screen.findByRole("checkbox", { name: "제목", hidden: true });
}

it("ColumnsButton에서 열을 숨기면 표에서 사라지고 store에 남는다", async () => {
  const { store, user } = setup();

  const title = await openSelector(user);
  expect(headers()).toEqual(["Id", "제목", "Author"]);
  await user.click(title);

  await waitFor(() => expect(headers()).toEqual(["Id", "Author"]));
  expect(screen.queryByText("첫 글")).toBeNull();
  expect(store.getItem("posts.datatable")).toEqual(["title"]);

  await user.click(screen.getByRole("checkbox", { name: "제목", hidden: true }));
  await waitFor(() => expect(headers()).toEqual(["Id", "제목", "Author"]));
});

it("위·아래 버튼으로 열 순서를 바꾼다", async () => {
  const { store, user } = setup();

  await openSelector(user);
  await user.click(screen.getByRole("button", { name: "아래로 이동 (Id)", hidden: true }));
  await waitFor(() => expect(headers()).toEqual(["제목", "Id", "Author"]));
  // react-admin처럼 옮긴 두 열까지만 순서를 적는다.
  expect(store.getItem("posts.datatable_columnRanks")).toEqual([1, 0]);

  await user.click(screen.getByRole("button", { name: "위로 이동 (Author)", hidden: true }));
  await waitFor(() => expect(headers()).toEqual(["제목", "Author", "Id"]));
});

it("초기화는 숨김과 순서를 기본으로 돌린다", async () => {
  const { store, user } = setup();

  const title = await openSelector(user);
  await user.click(screen.getByRole("button", { name: "아래로 이동 (Id)", hidden: true }));
  await waitFor(() => expect(headers()).toEqual(["제목", "Id", "Author"]));
  await user.click(title);
  await waitFor(() => expect(headers()).toEqual(["Id", "Author"]));

  await user.click(screen.getByRole("button", { name: "초기화", hidden: true }));

  await waitFor(() => expect(headers()).toEqual(["Id", "제목", "Author"]));
  expect(store.getItem("posts.datatable")).toEqual([]);
  expect(store.getItem("posts.datatable_columnRanks")).toBeUndefined();
});

it("끌기 손잡이의 키보드 이동으로도 열 순서를 바꾼다(G7)", async () => {
  const { store, user } = setup();

  await openSelector(user);
  const [idHandle] = await screen.findAllByRole("button", { name: /순서 바꾸기/, hidden: true });
  await user.click(idHandle!);
  await user.keyboard("{ArrowDown}{Escape}");

  await waitFor(() => expect(headers()).toEqual(["제목", "Id", "Author"]));
  expect(store.getItem("posts.datatable_columnRanks")).toEqual([1, 0]);
});

it("열 검색으로 걸러진 목록에서도 위·아래 버튼은 보이는 이웃 열의 자리로 옮긴다", async () => {
  const { store, user } = setup(
    <>
      <DataTable.Col source="id" />
      <DataTable.Col source="title" />
      <DataTable.Col source="author" />
      <DataTable.Col source="body" />
      <DataTable.Col source="views" />
      <DataTable.Col source="published" />
    </>,
  );
  await openSelector(user);
  await user.type(screen.getByRole("textbox", { name: "열 검색", hidden: true }), "d");
  // "d"가 든 열은 Id·Published뿐이다. Id를 내리면 Published 뒤로 간다.
  await waitFor(() =>
    expect(screen.queryByRole("checkbox", { name: "Author", hidden: true })).toBeNull(),
  );
  await user.click(screen.getByRole("button", { name: "아래로 이동 (Id)", hidden: true }));

  await waitFor(() =>
    expect(store.getItem("posts.datatable_columnRanks")).toEqual([1, 2, 3, 4, 5, 0]),
  );
  expect(headers()).toEqual(["제목", "Author", "본문", "Views", "Published", "Id"]);
});

it("열을 감싼 부품도 선택기에서 위·아래로 옮긴다", async () => {
  // 바깥 요소에 source·label이 없어도 안쪽 DataTable.Col 이름으로 그려진다.
  const AuthorColumn = () => <DataTable.Col source="author" />;
  const { user } = setup(
    <>
      <DataTable.Col source="id" />
      <DataTable.Col source="title" />
      <AuthorColumn />
    </>,
  );
  await openSelector(user);
  const up = await screen.findByRole("button", { name: "위로 이동 (Author)", hidden: true });
  await waitFor(() =>
    expect(up.hasAttribute("disabled") || up.getAttribute("aria-disabled") === "true").toBe(false),
  );
  await user.click(up);

  await waitFor(() => expect(headers()).toEqual(["Id", "Author", "제목"]));
});

it("같은 storeKey의 ColumnsButton 하나가 사라져도 다른 버튼의 선택기는 남는다", async () => {
  const user = userEvent.setup();
  function Buttons() {
    const [first, setFirst] = useState(true);
    return (
      <>
        {first ? <ColumnsButton /> : null}
        <ColumnsButton />
        <button type="button" onClick={() => setFirst(false)}>
          첫 버튼 치우기
        </button>
      </>
    );
  }
  setup(defaultColumns, { actions: <Buttons /> });
  await openSelector(user, 0);
  await openSelector(user, 1);
  await screen.findAllByRole("checkbox", { name: "제목", hidden: true });

  await user.click(screen.getByRole("button", { name: "첫 버튼 치우기", hidden: true }));

  await waitFor(() => expect(screen.getAllByRole("button", { name: "열" })).toHaveLength(1));
  expect(await screen.findByRole("checkbox", { name: "제목", hidden: true })).toBeTruthy();
});

it("moveRank는 react-admin처럼 순위를 못 찾으면 쓰지 않는다(undefined)", () => {
  expect(moveRank([2, 2], 0, 1)).toBeUndefined();
  expect(moveRank(undefined, 0, 1)).toEqual([1, 0]);
});

it("위·아래 버튼 이름은 ra.action.move_*_with_name 문구로 바꿀 수 있다", async () => {
  const base = createI18nProvider();
  const { user } = setup(defaultColumns, {
    i18nProvider: {
      ...base,
      translate: (key, options) =>
        key === "ra.action.move_down_with_name"
          ? `${String(options?.name)} 내리기`
          : base.translate(key, options),
    },
  });
  await openSelector(user);
  expect(screen.getByRole("button", { name: "Id 내리기", hidden: true })).toBeTruthy();
});
