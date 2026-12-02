// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { renderAdmin } from "../../../scripts/test/admin-render";
import {
  DataTable,
  List,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  testDataProvider,
  type GetListParams,
} from "..";

afterEach(cleanup);

const rows = Array.from({ length: 47 }, (_, i) => ({ id: i + 1, title: `글 ${i + 1}` }));
const table = (
  <DataTable>
    <DataTable.Col source="title" />
  </DataTable>
);

function setup(ui: ReactNode, initialEntries: string[], total: number | null = rows.length) {
  const getList = vi.fn(async (_resource: string, params: GetListParams) => {
    const { page, perPage } = params.pagination ?? { page: 1, perPage: 10 };
    const data = rows.slice((page - 1) * perPage, page * perPage);
    return (total === null ? { data, pageInfo: { hasNextPage: true } } : { data, total }) as never;
  });
  renderAdmin(
    <ResourceDefinitionContextProvider definitions={{ posts: { name: "posts", hasCreate: true } }}>
      <ResourceContextProvider value="posts">{ui}</ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    { dataProvider: testDataProvider({ getList }), initialEntries },
  );
  return { getList, user: userEvent.setup() };
}

it("shows page n of m and numbered page buttons when total is known", async () => {
  setup(<List>{table}</List>, ["/posts?page=2&perPage=10"]);

  expect(await screen.findByText("2 / 5 페이지")).toBeTruthy();
  const nav = screen.getByRole("navigation", { name: /./ });
  for (const name of ["1", "2", "3", "4", "5"])
    expect(screen.getByRole("button", { name: `${name} 페이지로 이동` })).toBeTruthy();
  expect(nav.querySelector('[aria-current="page"]')?.textContent).toBe("2");
});

it("long ranges collapse the middle pages into an ellipsis", async () => {
  setup(<List>{table}</List>, ["/posts?page=1&perPage=10"], 200);

  expect(await screen.findByText("1 / 20 페이지")).toBeTruthy();
  expect(screen.getByRole("button", { name: "20 페이지로 이동" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "10 페이지로 이동" })).toBeNull();
  expect(screen.getByRole("navigation", { name: /./ }).textContent).toContain("…");
});

it("first and last buttons jump to the edges", async () => {
  const { getList, user } = setup(<List>{table}</List>, ["/posts?page=2&perPage=10"]);

  await user.click(await screen.findByRole("button", { name: "마지막 페이지로 이동" }));
  expect(await screen.findByText("5 / 5 페이지")).toBeTruthy();
  expect(getList).toHaveBeenLastCalledWith(
    "posts",
    expect.objectContaining({ pagination: { page: 5, perPage: 10 } }),
  );
  await user.click(screen.getByRole("button", { name: "첫 페이지로 이동" }));
  expect(await screen.findByText("1 / 5 페이지")).toBeTruthy();
});

it("falls back to previous/next when total is unknown", async () => {
  setup(<List>{table}</List>, ["/posts?page=1&perPage=10"], null);

  expect(await screen.findByRole("button", { name: "다음 페이지로 이동" })).toBeTruthy();
  expect(screen.queryByText(/\d+ \/ \d+ 페이지/)).toBeNull();
  expect(screen.queryByRole("button", { name: "마지막 페이지로 이동" })).toBeNull();
  expect(screen.queryByRole("button", { name: "1 페이지로 이동" })).toBeNull();
  expect(screen.getByText("1-10 / 10 이상")).toBeTruthy();
});

it("bulk actions bar appears when rows are selected and shows the count", async () => {
  const { user } = setup(<List>{table}</List>, ["/posts"]);

  const [first, second] = await screen.findAllByRole("checkbox", { name: "이 행 선택" });
  expect(screen.queryByText("1개 선택됨")).toBeNull();
  await user.click(first!);
  expect(await screen.findByText("1개 선택됨")).toBeTruthy();
  await user.click(second!);
  expect(await screen.findByText("2개 선택됨")).toBeTruthy();
});

it("bulk bar is a floating pill after the table box and renders only while rows are selected", async () => {
  const { user } = setup(<List>{table}</List>, ["/posts"]);

  const [first] = await screen.findAllByRole("checkbox", { name: "이 행 선택" });
  const box = document.querySelector<HTMLElement>(".RaDataTableBox")!;
  // 표 상자는 카드(14px)보다 작은 모서리를 slate의 card variant:transparent에서 받는다.
  expect(box.dataset.variant).toBe("transparent");
  expect(document.querySelector(".RaBulkActionsToolbar")).toBeNull();
  await user.click(first!);
  const bar = await waitFor(() => {
    const found = document.querySelector<HTMLElement>(".RaBulkActionsToolbar");
    expect(found).toBeTruthy();
    return found!;
  });
  expect(box.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(within(bar).getByText("1개 선택됨")).toBeTruthy();
  await user.click(within(bar).getByRole("button", { name: "선택 해제" }));
  await waitFor(() => expect(document.querySelector(".RaBulkActionsToolbar")).toBeNull());
});
