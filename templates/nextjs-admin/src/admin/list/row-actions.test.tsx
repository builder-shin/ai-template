// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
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
  { authProvider, rowClick }: { authProvider?: AuthProvider; rowClick?: () => string } = {},
) {
  const remove = vi.fn(async () => ({ data: { id: 1 } }) as never);
  renderAdmin(
    <ResourceDefinitionContextProvider
      definitions={{ posts: { name: "posts", hasList: true, hasShow: true, hasEdit: true } }}
    >
      <ResourceContextProvider value="posts">
        <Where />
        <DataTable
          data={[{ id: 1, title: "첫 글" }]}
          rowClick={rowClick ?? false}
          sort={{ field: "id", order: "ASC" }}
        >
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
  const confirm = dialog.querySelectorAll("button");
  await userEvent.click(confirm[confirm.length - 1]!);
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
