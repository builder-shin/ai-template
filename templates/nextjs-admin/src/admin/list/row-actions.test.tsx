// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAdmin } from "../../../scripts/test/admin-render";
import {
  DataTable,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  RowActions,
  testDataProvider,
  useLocation,
  type AuthProvider,
  type RowActionsProps,
} from "..";

afterEach(cleanup);

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

function setup(
  props: RowActionsProps = {},
  {
    authProvider,
    rowClick,
    data = [{ id: 1, title: "첫 글" }],
  }: {
    authProvider?: AuthProvider;
    rowClick?: string | (() => string);
    data?: { id: number; title: string }[];
  } = {},
) {
  const remove = vi.fn(async () => ({ data: { id: 1 } }) as never);
  renderAdmin(
    <ResourceDefinitionContextProvider
      definitions={{ posts: { name: "posts", hasList: true, hasShow: true, hasEdit: true } }}
    >
      <ResourceContextProvider value="posts">
        <Where />
        <DataTable data={data} rowClick={rowClick ?? false} sort={{ field: "id", order: "ASC" }}>
          <DataTable.Col source="title" />
          <DataTable.Col>
            <RowActions {...props} />
          </DataTable.Col>
        </DataTable>
      </ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    {
      dataProvider: testDataProvider({ delete: remove }),
      ...(authProvider ? { authProvider } : {}),
    },
  );
  return { remove };
}

const denyAll: AuthProvider = {
  login: async () => {},
  logout: async () => {},
  checkAuth: async () => {},
  checkError: async () => {},
  getPermissions: async () => [],
  canAccess: async () => false,
};

const open = async () =>
  userEvent.click(await screen.findByRole("button", { name: /row actions|행 동작/i }));

it("shows only permitted actions", async () => {
  setup(
    {},
    {
      authProvider: {
        login: async () => {},
        logout: async () => {},
        checkAuth: async () => {},
        checkError: async () => {},
        getPermissions: async () => [],
        canAccess: async ({ action }) => action !== "delete",
      },
    },
  );
  await open();
  expect(await screen.findByRole("menuitem", { name: /show|보기/i })).toBeTruthy();
  expect(screen.getByRole("menuitem", { name: /edit|수정|편집/i })).toBeTruthy();
  expect(screen.queryByRole("menuitem", { name: /delete|삭제/i })).toBeNull();
});

it("edit navigates to the edit page", async () => {
  setup();
  await open();
  await userEvent.click(await screen.findByRole("menuitem", { name: /edit|수정|편집/i }));
  await waitFor(() => expect(screen.getByTestId("where").textContent).toBe("/posts/1"));
});

it("delete asks for confirmation then deletes", async () => {
  const { remove } = setup();
  await open();
  await userEvent.click(await screen.findByRole("menuitem", { name: /delete|삭제/i }));
  expect(remove).not.toHaveBeenCalled();
  const dialog = await screen.findByRole("alertdialog");
  await userEvent.click(within(dialog).getByRole("button", { name: /confirm|확인/i }));
  await waitFor(() => expect(remove).toHaveBeenCalled());
});

it("opening the menu does not trigger rowClick", async () => {
  const rowClick = vi.fn(() => "show");
  setup({}, { rowClick });
  await open();
  await userEvent.click(await screen.findByRole("menuitem", { name: /show|보기/i }));
  expect(rowClick).not.toHaveBeenCalled();
});

it("renders nothing when no action is permitted", async () => {
  setup({ actions: [] });
  await screen.findByText("첫 글");
  expect(screen.queryByRole("button", { name: /row actions|행 동작/i })).toBeNull();
});

it("renders nothing when canAccess denies every action", async () => {
  setup({}, { authProvider: denyAll });
  await screen.findByText("첫 글");
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(screen.queryByRole("button", { name: /row actions|행 동작/i })).toBeNull();
});

it("cancelling the delete confirm does not trigger rowClick", async () => {
  const { remove } = setup({}, { rowClick: "show" });
  await open();
  await userEvent.click(await screen.findByRole("menuitem", { name: /delete|삭제/i }));
  const dialog = await screen.findByRole("alertdialog");
  expect(dialog.closest("tr")).not.toBeNull();
  fireEvent.click(dialog); // 바깥(backdrop) 클릭
  await userEvent.click(within(dialog).getByRole("button", { name: /cancel|취소/i }));
  expect(remove).not.toHaveBeenCalled();
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(screen.getByTestId("where").textContent).toBe("/");
});

it("confirming the delete does not navigate to show", async () => {
  const { remove } = setup({}, { rowClick: "show" });
  await open();
  await userEvent.click(await screen.findByRole("menuitem", { name: /delete|삭제/i }));
  const dialog = await screen.findByRole("alertdialog");
  await userEvent.click(within(dialog).getByRole("button", { name: /confirm|확인/i }));
  await waitFor(() => expect(remove).toHaveBeenCalled());
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(screen.getByTestId("where").textContent).toBe("/");
});

it("sanity: rowClick show navigates on a plain row click", async () => {
  setup({}, { rowClick: "show" });
  await userEvent.click(await screen.findByText("첫 글"));
  await waitFor(() => expect(screen.getByTestId("where").textContent).toBe("/posts/1/show"));
});

it("gives each row's button its own accessible name", async () => {
  setup(
    {},
    {
      data: [
        { id: 1, title: "첫 글" },
        { id: 2, title: "둘째 글" },
      ],
    },
  );
  const buttons = await screen.findAllByRole("button", { name: /row actions|행 동작/i });
  expect(buttons).toHaveLength(2);
  const names = buttons.map((button) => button.getAttribute("aria-label") ?? button.textContent);
  expect(new Set(names).size).toBe(2);
  expect(names[0]).toContain("첫 글");
  expect(names[1]).toContain("둘째 글");
});
