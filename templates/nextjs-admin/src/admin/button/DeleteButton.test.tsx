// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { createI18nProvider, renderAdmin } from "../../../scripts/test/admin-render";
import {
  DeleteButton,
  Edit,
  ListButton,
  Notification,
  RecordContextProvider,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  SimpleForm,
  testDataProvider,
  TextInput,
  useLocation,
  type AuthProvider,
  type DataProvider,
  type I18nProvider,
} from "..";

afterEach(cleanup);

// resources.posts.* 키는 Task 13이 앱 카탈로그에 더한다. 여기서는 테스트가 직접 준다(F8).
const messages: Record<string, string> = { "resources.posts.name": "글" };
const base = createI18nProvider();
const i18nProvider: I18nProvider = {
  ...base,
  translate: (key, options) => messages[key] ?? base.translate(key, options),
};

const post = { id: 1, title: "첫 글" };

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}
const where = () => screen.getByTestId("where").textContent;

function setup(
  ui: ReactNode,
  {
    dataProvider = {},
    authProvider,
  }: { dataProvider?: Partial<DataProvider>; authProvider?: AuthProvider } = {},
) {
  const remove = vi.fn(async () => ({ data: post }));
  renderAdmin(
    <ResourceDefinitionContextProvider
      definitions={{ posts: { name: "posts", hasList: true, hasEdit: true } }}
    >
      <ResourceContextProvider value="posts">
        {ui}
        <Where />
      </ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    {
      dataProvider: testDataProvider({
        getOne: async () => ({ data: post }),
        delete: remove,
        ...dataProvider,
      } as never),
      i18nProvider,
      initialEntries: ["/posts/1"],
      ...(authProvider ? { authProvider } : {}),
    },
  );
  return { remove, user: userEvent.setup() };
}

it("DeleteButton은 undoable이면 바로 목록으로 가고 실행 취소하면 delete를 부르지 않는다", async () => {
  // Edit 툴바의 기본 DeleteButton은 SaveContext의 mutationMode(기본 undoable)를 따른다.
  const { remove, user } = setup(
    <>
      <Edit id={1}>
        <SimpleForm>
          <TextInput source="title" />
        </SimpleForm>
      </Edit>
      <Notification />
    </>,
  );

  await user.click(await screen.findByRole("button", { name: "삭제" }));

  // ra-core는 undoable의 성공 처리(알림·이동)를 다음 틱에 부른다.
  await waitFor(() => expect(where()).toBe("/posts"));
  expect(screen.queryByRole("alertdialog", { hidden: true })).toBeNull();
  // 토스트 영역은 jsdom이 열지 못하는 popover 안에 있다.
  await user.click(await screen.findByRole("button", { name: "되돌리기", hidden: true }));
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(remove).not.toHaveBeenCalled();
});

it("pessimistic이면 Confirm에서 확인해야 delete를 부른다", async () => {
  const { remove, user } = setup(
    <RecordContextProvider value={post}>
      <DeleteButton mutationMode="pessimistic" />
    </RecordContextProvider>,
  );

  await user.click(await screen.findByRole("button", { name: "삭제" }));
  expect(remove).not.toHaveBeenCalled();
  expect(where()).toBe("/posts/1");

  await user.click(await screen.findByRole("button", { name: "확인", hidden: true }));

  await waitFor(() => expect(where()).toBe("/posts"));
  expect(remove).toHaveBeenCalledTimes(1);
  expect(remove).toHaveBeenCalledWith("posts", { id: 1, previousData: post, meta: undefined });
  // Astryx AlertDialog는 실행 버튼 뒤에 스스로 닫지 않으므로 DeleteButton이 끝난 뒤 닫는다.
  await waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull());
});

it("삭제 권한이 없으면 그리지 않는다", async () => {
  const authProvider: AuthProvider = {
    login: async () => undefined,
    logout: async () => undefined,
    checkAuth: async () => undefined,
    checkError: async () => undefined,
    canAccess: async ({ action }: { action: string }) => action !== "delete",
  };
  setup(
    <RecordContextProvider value={post}>
      <DeleteButton />
      <ListButton />
    </RecordContextProvider>,
    { authProvider },
  );

  // 목록 권한은 있으므로 ListButton이 보이면 권한 확인이 끝난 것이다.
  expect((await screen.findByRole("link", { name: "목록" })).getAttribute("href")).toBe("/posts");
  expect(screen.queryByRole("button", { name: "삭제" })).toBeNull();
});
