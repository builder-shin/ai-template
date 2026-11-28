// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { memoryDataProvider, renderAdminApp, toastTexts } from "../../../scripts/test/admin-render";
import {
  BulkExportButton,
  BulkUpdateButton,
  DataTable,
  DeleteWithConfirmButton,
  List,
  Resource,
  Show,
  SimpleShowLayout,
  TextField,
  TopToolbar,
  UpdateButton,
  UpdateWithConfirmButton,
} from "..";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const db = () => ({
  posts: [
    { id: 1, title: "Hello", views: 5 },
    { id: 2, title: "World", views: 7 },
  ],
});

function setup(list: () => ReactNode, extra: { show?: () => ReactNode; path?: string } = {}) {
  const dataProvider = memoryDataProvider(db());
  renderAdminApp(
    <Resource name="posts" list={list} {...(extra.show ? { show: extra.show } : {})} />,
    {
      dataProvider,
      path: extra.path ?? "/posts",
    },
  );
  return { dataProvider, user: userEvent.setup() };
}

async function updateWithUndoable(undo: boolean) {
  const PostShow = () => (
    <Show
      actions={
        <TopToolbar>
          <UpdateButton label="Reset views" data={{ views: 0 }} />
        </TopToolbar>
      }
    >
      <SimpleShowLayout>
        <TextField source="title" />
      </SimpleShowLayout>
    </Show>
  );
  const { dataProvider } = setup(() => null, { show: PostShow, path: "/posts/1/show" });
  const update = vi.spyOn(dataProvider, "update");
  await screen.findByText("Hello");
  const button = screen.getByRole("button", { name: "Reset views" });

  vi.useFakeTimers();
  // jsdom 문서는 포커스가 없어 Astryx가 자동 숨김 타이머를 멈춘다.
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  fireEvent.click(button);
  await act(() => vi.advanceTimersByTimeAsync(0));
  expect(toastTexts("1개 항목을 수정했습니다")).toHaveLength(1);
  expect(screen.queryByRole("alertdialog", { hidden: true })).toBeNull();
  expect(update).not.toHaveBeenCalled();

  if (undo) fireEvent.click(screen.getByRole("button", { name: "되돌리기", hidden: true }));
  await act(() => vi.advanceTimersByTimeAsync(4000));
  return update;
}

it("UpdateButton은 undoable이면 알림 뒤 update(data)를 부르고 실행 취소하면 부르지 않는다", async () => {
  expect(await updateWithUndoable(true)).not.toHaveBeenCalled();
  cleanup();
  vi.useRealTimers();
  expect(await updateWithUndoable(false)).toHaveBeenCalledWith(
    "posts",
    expect.objectContaining({ id: 1, data: { views: 0 } }),
  );
});

it("UpdateButton pessimistic은 Confirm 뒤 update를 부르고 목록 캐시에 결과를 반영한다", async () => {
  const PostList = () => (
    <List>
      <DataTable bulkActionButtons={false}>
        <DataTable.Col source="title" />
        <DataTable.Col source="views" />
        <DataTable.Col>
          <UpdateWithConfirmButton label="Reset" data={{ views: 0 }} />
        </DataTable.Col>
      </DataTable>
    </List>
  );
  const { dataProvider, user } = setup(PostList);
  const update = vi.spyOn(dataProvider, "update");
  const getList = vi.spyOn(dataProvider, "getList");
  const [first] = await screen.findAllByRole("button", { name: "Reset" });
  const listCalls = getList.mock.calls.length;

  await user.click(first!);
  expect(update).not.toHaveBeenCalled();
  // 행마다 Confirm이 있으니 열린 것 안에서 고른다.
  await user.click(within(await openDialog()).getByRole("button", { name: "확인", hidden: true }));

  await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
  expect(update).toHaveBeenCalledWith(
    "posts",
    expect.objectContaining({ id: 1, data: { views: 0 } }),
  );
  // 대화상자는 감싼 onSuccess에서 닫힌다. ra-core useUpdate는 pessimistic에서 무효화 대신
  // 서버 응답으로 getList 캐시를 고친다. 감싼 onSuccess가 그 처리를 막지 않아야 한다.
  await waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull());
  expect(await screen.findByRole("cell", { name: "0" })).toBeTruthy();
  expect(screen.queryByRole("cell", { name: "5" })).toBeNull();
  expect(getList).toHaveBeenCalledTimes(listCalls);
  await waitFor(() => expect(toastTexts("1개 항목을 수정했습니다")).toHaveLength(1));
});

const openDialog = () =>
  waitFor(() => {
    const dialog = document.querySelector<HTMLElement>("dialog[open]");
    expect(dialog).not.toBeNull();
    return dialog!;
  });

function BulkList({ bulk }: { bulk: ReactNode }) {
  return (
    <List>
      <DataTable bulkActionButtons={bulk}>
        <DataTable.Col source="title" />
      </DataTable>
    </List>
  );
}

it("BulkUpdateButton은 선택한 id로 updateMany(data)를 부르고 선택을 푼다", async () => {
  const { dataProvider, user } = setup(() => (
    <BulkList bulk={<BulkUpdateButton mutationMode="pessimistic" data={{ views: 0 }} />} />
  ));
  const updateMany = vi.spyOn(dataProvider, "updateMany");
  const [first] = await screen.findAllByRole("checkbox", { name: "이 행 선택" });
  // Astryx 체크박스의 눌림 효과는 pointerup에서 getComputedStyle로 테마 토큰을 읽는다.
  // jsdom에선 그 한 번이 10초쯤 걸리므로 포인터 이벤트 없이 클릭만 보낸다.
  fireEvent.click(first!);
  expect(await screen.findByText("1개 선택됨")).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "수정" }));
  expect(within(await openDialog()).getByText(/1개 수정$/)).toBeTruthy();
  await user.click(await screen.findByRole("button", { name: "확인", hidden: true }));

  await waitFor(() =>
    expect(updateMany).toHaveBeenCalledWith(
      "posts",
      expect.objectContaining({ ids: [1], data: { views: 0 } }),
    ),
  );
  await waitFor(() => expect(screen.queryByText("1개 선택됨")).toBeNull());
  await waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull());
});

async function bulkUpdateWithUndoable(undo: boolean) {
  const { dataProvider } = setup(() => (
    <BulkList bulk={<BulkUpdateButton data={{ views: 0 }} />} />
  ));
  const updateMany = vi.spyOn(dataProvider, "updateMany");
  const [first] = await screen.findAllByRole("checkbox", { name: "이 행 선택" });
  fireEvent.click(first!);
  const button = await screen.findByRole("button", { name: "수정" });

  vi.useFakeTimers();
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  fireEvent.click(button);
  await act(() => vi.advanceTimersByTimeAsync(0));
  expect(toastTexts("1개 항목을 수정했습니다")).toHaveLength(1);
  expect(screen.queryByText("1개 선택됨")).toBeNull();
  expect(updateMany).not.toHaveBeenCalled();

  if (undo) fireEvent.click(screen.getByRole("button", { name: "되돌리기", hidden: true }));
  await act(() => vi.advanceTimersByTimeAsync(4000));
  return updateMany;
}

it("BulkUpdateButton은 undoable이면 알림이 끝난 뒤 updateMany를 부르고 실행 취소하면 부르지 않는다", async () => {
  expect(await bulkUpdateWithUndoable(true)).not.toHaveBeenCalled();
  cleanup();
  vi.useRealTimers();
  expect(await bulkUpdateWithUndoable(false)).toHaveBeenCalledWith(
    "posts",
    expect.objectContaining({ ids: [1], data: { views: 0 } }),
  );
});

it("BulkExportButton은 선택한 레코드만 exporter에 넘긴다", async () => {
  const exporter = vi.fn();
  const { dataProvider, user } = setup(() => (
    <BulkList
      bulk={<BulkExportButton label="선택 내보내기" exporter={exporter} meta={{ a: 1 }} />}
    />
  ));
  const getMany = vi.spyOn(dataProvider, "getMany");
  const checkboxes = await screen.findAllByRole("checkbox", { name: "이 행 선택" });
  // 체크박스는 위 시험처럼 포인터 이벤트 없이 누른다.
  fireEvent.click(checkboxes[1]!);

  await user.click(await screen.findByRole("button", { name: "선택 내보내기" }));
  await waitFor(() => expect(exporter).toHaveBeenCalledTimes(1));
  expect(getMany).toHaveBeenCalledWith("posts", { ids: [2], meta: { a: 1 } });
  expect(exporter.mock.calls[0]![0]).toEqual([{ id: 2, title: "World", views: 7 }]);
  expect(exporter.mock.calls[0]![3]).toBe("posts");
});

it("고정 래퍼는 mutationMode를 바꿀 수 없다", async () => {
  const PostShow = () => (
    <Show
      actions={
        <TopToolbar>
          {/* 타입은 undoable을 막는다. 런타임에도 무시하는지 본다. */}
          <DeleteWithConfirmButton {...({ mutationMode: "undoable" } as object)} />
        </TopToolbar>
      }
    >
      <TextField source="title" />
    </Show>
  );
  const { dataProvider, user } = setup(() => <p>posts list</p>, {
    show: PostShow,
    path: "/posts/1/show",
  });
  const remove = vi.spyOn(dataProvider, "delete");

  await user.click(await screen.findByRole("button", { name: "삭제" }));
  expect(await screen.findByRole("alertdialog", { hidden: true })).toBeTruthy();
  expect(remove).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "확인", hidden: true }));
  await waitFor(() => expect(remove).toHaveBeenCalledTimes(1));
  expect(await screen.findByText("posts list")).toBeTruthy();
});
