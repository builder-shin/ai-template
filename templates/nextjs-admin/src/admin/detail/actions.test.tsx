// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HStack } from "@astryxdesign/core/Stack";
import type { ReactNode } from "react";
import { renderAdmin } from "../../../scripts/test/admin-render";
import {
  CreateActions,
  CreateView,
  CreateContextProvider,
  Edit,
  EditActions,
  RecordContextProvider,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  SaveButton,
  ShowActions,
  SimpleForm,
  testDataProvider,
  TextInput,
  Toolbar,
  type CreateControllerResult,
  type DataProvider,
} from "..";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const post = { id: 1, title: "첫 글" };

const allViews = { hasList: true, hasCreate: true, hasEdit: true, hasShow: true };

function setup(ui: ReactNode, dataProvider: Partial<DataProvider> = {}, views = allViews) {
  const getOne = vi.fn(async () => ({ data: post }));
  renderAdmin(
    <ResourceDefinitionContextProvider definitions={{ posts: { name: "posts", ...views } }}>
      <ResourceContextProvider value="posts">{ui}</ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    {
      dataProvider: testDataProvider({ getOne, ...dataProvider } as never),
      initialEntries: ["/posts/1"],
    },
  );
  return { user: userEvent.setup() };
}

const editForm = (props: Record<string, unknown> = {}, toolbar?: ReactNode) => (
  <Edit id={1} {...props}>
    <SimpleForm {...(toolbar ? { toolbar } : {})}>
      <TextInput source="title" />
    </SimpleForm>
  </Edit>
);

it("EditView 기본 actions는 ShowButton이다", async () => {
  setup(editForm());
  await screen.findByDisplayValue("첫 글");
  const defaults = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
  expect(screen.getByRole("link", { name: "보기" }).getAttribute("href")).toBe("/posts/1/show");
  cleanup();

  // 같은 결과를 EditActions가 낸다.
  setup(editForm({ actions: <EditActions /> }));
  await screen.findByDisplayValue("첫 글");
  expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(defaults);
});

it("ShowActions는 EditButton, CreateActions는 ListButton이고 CreateView 기본 actions는 없다", async () => {
  setup(
    <>
      <RecordContextProvider value={post}>
        <ShowActions />
      </RecordContextProvider>
      <CreateActions />
      <CreateContextProvider value={{ defaultTitle: "만들기" } as CreateControllerResult}>
        <CreateView>
          <p>form</p>
        </CreateView>
      </CreateContextProvider>
    </>,
  );
  expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
    "/posts/1",
    "/posts",
  ]);
});

it("화면이 없는 리소스(has* false)면 Edit·Show·Create actions가 그 버튼을 그리지 않는다", async () => {
  setup(
    <RecordContextProvider value={post}>
      <EditActions />
      <ShowActions />
      <CreateActions />
    </RecordContextProvider>,
    {},
    { hasList: false, hasCreate: false, hasEdit: false, hasShow: false },
  );
  expect(screen.queryAllByRole("link")).toHaveLength(0);
  cleanup();

  // 대조: 같은 actions가 화면이 있으면 보기·수정·목록 링크를 그린다.
  setup(
    <RecordContextProvider value={post}>
      <EditActions />
      <ShowActions />
      <CreateActions />
    </RecordContextProvider>,
  );
  expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
    "/posts/1/show",
    "/posts/1",
    "/posts",
  ]);
});

it("pessimistic Edit의 Toolbar 삭제는 Confirm 뒤에 delete를 부른다", async () => {
  const remove = vi.fn(async () => ({ data: post }));
  const { user } = setup(editForm({ mutationMode: "pessimistic" }), { delete: remove } as never);
  await screen.findByDisplayValue("첫 글");

  await user.click(screen.getByRole("button", { name: "삭제" }));
  expect(remove).not.toHaveBeenCalled();
  const confirm = await screen.findByRole("button", { name: "확인", hidden: true });
  await user.click(confirm);

  await waitFor(() => expect(remove).toHaveBeenCalledTimes(1));
  expect(remove).toHaveBeenCalledWith("posts", expect.objectContaining({ id: 1 }));
});

it("SaveButton alwaysEnable은 바뀐 값이 없어도 켜져 있다", async () => {
  setup(
    editForm(
      {},
      <Toolbar>
        <SaveButton alwaysEnable />
      </Toolbar>,
    ),
  );
  await screen.findByDisplayValue("첫 글");
  expect(screen.getByRole("button", { name: "저장" }).getAttribute("aria-disabled")).not.toBe(
    "true",
  );
});

/** Astryx HStack의 hAlign이 다는 StyleX 클래스. 기본 HStack에 없는 클래스만 남긴다. */
function alignClass(hAlign: "start" | "between") {
  const { container } = render(
    <>
      <HStack>-</HStack>
      <HStack hAlign={hAlign}>-</HStack>
    </>,
  );
  const [base, aligned] = Array.from(container.children).map((el) => el.className.split(" "));
  cleanup();
  return aligned!.filter((name) => !base!.includes(name));
}

it("사용자 Toolbar 자식은 시작 정렬이다", async () => {
  const [start] = alignClass("start");
  const [between] = alignClass("between");
  setup(
    editForm(
      {},
      <Toolbar>
        <SaveButton />
      </Toolbar>,
    ),
  );
  await screen.findByDisplayValue("첫 글");
  const custom = screen.getByRole("toolbar").className.split(" ");
  expect(custom).toContain(start);
  expect(custom).not.toContain(between);
  cleanup();

  // 자식이 없으면 SaveButton과 DeleteButton을 양 끝에 둔다.
  setup(editForm());
  await screen.findByDisplayValue("첫 글");
  expect(screen.getByRole("toolbar").className.split(" ")).toContain(between);
});
