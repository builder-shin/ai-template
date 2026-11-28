// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { memoryDataProvider, renderAdmin } from "../../../scripts/test/admin-render";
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

function setup() {
  const store = memoryStore();
  renderAdmin(
    <ResourceDefinitionContextProvider definitions={{ posts: { name: "posts" } }}>
      <ResourceContextProvider value="posts">
        <List
          actions={
            <TopToolbar>
              <ColumnsButton />
            </TopToolbar>
          }
        >
          <DataTable bulkActionButtons={false}>
            <DataTable.Col source="id" />
            <DataTable.Col source="title" />
            <DataTable.Col source="author" />
          </DataTable>
        </List>
      </ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    { dataProvider: memoryDataProvider({ posts: rows }), store },
  );
  return { store, user: userEvent.setup() };
}

const headers = () => screen.getAllByRole("columnheader").map((cell) => cell.textContent);

async function openSelector(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByText("첫 글");
  await user.click(screen.getByRole("button", { name: "열" }));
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
  const [moveIdDown] = screen.getAllByRole("button", { name: "아래로 이동", hidden: true });
  await user.click(moveIdDown!);
  await waitFor(() => expect(headers()).toEqual(["제목", "Id", "Author"]));
  // react-admin처럼 옮긴 두 열까지만 순서를 적는다.
  expect(store.getItem("posts.datatable_columnRanks")).toEqual([1, 0]);

  const moveAuthorUp = screen.getAllByRole("button", { name: "위로 이동", hidden: true })[2]!;
  await user.click(moveAuthorUp);
  await waitFor(() => expect(headers()).toEqual(["제목", "Author", "Id"]));
});

it("초기화는 숨김과 순서를 기본으로 돌린다", async () => {
  const { store, user } = setup();

  const title = await openSelector(user);
  await user.click(screen.getAllByRole("button", { name: "아래로 이동", hidden: true })[0]!);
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
