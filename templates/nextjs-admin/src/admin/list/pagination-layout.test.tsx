// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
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
  for (const n of ["1", "3", "5"])
    expect(screen.getByRole("button", { name: new RegExp(`^${n}$|${n}`) })).toBeTruthy();
  expect(nav.querySelector('[aria-current="page"]')?.textContent).toBe("2");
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
