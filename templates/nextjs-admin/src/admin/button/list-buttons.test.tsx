// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { createI18nProvider, renderAdmin } from "../../../scripts/test/admin-render";
import {
  BulkDeleteButton,
  CreateButton,
  DataTable,
  EditButton,
  ExportButton,
  List,
  Notification,
  RecordContextProvider,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  ShowButton,
  testDataProvider,
  type AuthProvider,
  type DataProvider,
  type I18nProvider,
} from "..";
import { defaultAutoHideDuration } from "../layout/keys";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// resources.posts.* 키는 Task 13이 앱 카탈로그에 더한다. 여기서는 테스트가 직접 준다(F8).
const messages: Record<string, string> = { "resources.posts.name": "글" };
const base = createI18nProvider();
const i18nProvider: I18nProvider = {
  ...base,
  translate: (key, options) => messages[key] ?? base.translate(key, options),
};

const rows = [
  { id: 1, title: "첫 글" },
  { id: 2, title: "둘째 글" },
];

function setup(
  ui: ReactNode,
  {
    dataProvider = {},
    authProvider,
  }: { dataProvider?: Partial<DataProvider>; authProvider?: AuthProvider } = {},
) {
  const getList = vi.fn(async () => ({ data: rows, total: rows.length }));
  const provider = testDataProvider({ getList, ...dataProvider } as never);
  renderAdmin(
    <ResourceDefinitionContextProvider
      definitions={{ posts: { name: "posts", hasCreate: true, hasEdit: true, hasShow: true } }}
    >
      <ResourceContextProvider value="posts">{ui}</ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    { dataProvider: provider, i18nProvider, ...(authProvider ? { authProvider } : {}) },
  );
  return { getList, user: userEvent.setup() };
}

const auth = (allowed: boolean): AuthProvider => ({
  login: async () => undefined,
  logout: async () => undefined,
  checkAuth: async () => undefined,
  checkError: async () => undefined,
  // 목록 자체는 열려야 버튼의 권한 검사를 볼 수 있다.
  canAccess: async ({ action }: { action: string }) => allowed || action === "list",
});

it("CreateButton·EditButton·ShowButton·BulkDeleteButton은 canAccess가 거짓이면 그리지 않는다", async () => {
  for (const allowed of [true, false]) {
    setup(
      <List actions={false} pagination={false}>
        <RecordContextProvider value={rows[0]!}>
          <CreateButton />
          <EditButton />
          <ShowButton />
          <BulkDeleteButton />
          <ExportButton />
        </RecordContextProvider>
      </List>,
      { authProvider: auth(allowed) },
    );
    if (allowed) {
      expect(await screen.findByRole("link", { name: "만들기" })).toBeTruthy();
      expect(screen.getByRole("link", { name: "수정" }).getAttribute("href")).toBe("/posts/1");
      expect(screen.getByRole("link", { name: "보기" }).getAttribute("href")).toBe("/posts/1/show");
      expect(screen.getByRole("button", { name: "삭제" })).toBeTruthy();
    } else {
      expect(await screen.findByRole("button", { name: "내보내기" })).toBeTruthy();
      await waitFor(() => expect(screen.queryByRole("link")).toBeNull());
      // react-admin 5.15.7 ExportButton은 권한을 보지 않는다.
      expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
        "내보내기",
      ]);
    }
    cleanup();
  }
});

it("ExportButton은 현재 필터·정렬로 maxResults만큼 읽어 exporter에 넘긴다", async () => {
  const exporter = vi.fn();
  const { getList, user } = setup(
    <List
      actions={false}
      filter={{ status: "published" }}
      filterDefaultValues={{ q: "안녕" }}
      sort={{ field: "title", order: "ASC" }}
    >
      <ExportButton exporter={exporter} maxResults={500} />
    </List>,
  );

  await user.click(await screen.findByRole("button", { name: "내보내기" }));

  await waitFor(() => expect(exporter).toHaveBeenCalledTimes(1));
  expect(getList).toHaveBeenLastCalledWith("posts", {
    sort: { field: "title", order: "ASC" },
    filter: { q: "안녕", status: "published" },
    pagination: { page: 1, perPage: 500 },
    meta: undefined,
  });
  // useDataProvider는 provider를 감싼 객체를 준다.
  expect(exporter).toHaveBeenCalledWith(
    rows,
    expect.any(Function),
    expect.objectContaining({ getList: expect.any(Function) }),
    "posts",
  );
});

async function bulkDeleteWithUndoable(undo: boolean) {
  const deleteMany = vi.fn(async () => ({ data: [1] }));
  const { user } = setup(
    <>
      <List>
        <DataTable>
          <DataTable.Col source="title" />
        </DataTable>
      </List>
      <Notification />
    </>,
    { dataProvider: { deleteMany } as never },
  );

  const [first] = await screen.findAllByRole("checkbox", { name: "이 행 선택" });
  await user.click(first!);
  const button = await screen.findByRole("button", { name: "삭제" });

  vi.useFakeTimers();
  // jsdom 문서는 포커스가 없어 Astryx가 자동 숨김 타이머를 멈춘다.
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  fireEvent.click(button);
  await act(() => vi.advanceTimersByTimeAsync(0));
  expect(deleteMany).not.toHaveBeenCalled();

  // 토스트 영역은 jsdom이 열지 못하는 popover 안에 있다.
  if (undo) fireEvent.click(screen.getByRole("button", { name: "되돌리기", hidden: true }));
  await act(() => vi.advanceTimersByTimeAsync(defaultAutoHideDuration));
  return deleteMany;
}

it("BulkDeleteButton은 undoable이면 알림을 띄우고 실행 취소하면 deleteMany를 부르지 않는다", async () => {
  expect(await bulkDeleteWithUndoable(true)).not.toHaveBeenCalled();
  expect(screen.getByText("첫 글")).toBeTruthy();
});

it("BulkDeleteButton은 undoable에서 실행 취소하지 않으면 알림이 끝난 뒤 deleteMany를 부른다", async () => {
  expect(await bulkDeleteWithUndoable(false)).toHaveBeenCalledWith("posts", {
    ids: [1],
    meta: undefined,
  });
});

it("BulkDeleteButton은 pessimistic 삭제 뒤 목록을 다시 읽고 대화상자를 닫는다", async () => {
  const deleteMany = vi.fn(async () => ({ data: [1] }));
  const { getList, user } = setup(
    <List>
      <DataTable bulkActionButtons={<BulkDeleteButton mutationMode="pessimistic" />}>
        <DataTable.Col source="title" />
      </DataTable>
    </List>,
    { dataProvider: { deleteMany } as never },
  );

  const [first] = await screen.findAllByRole("checkbox", { name: "이 행 선택" });
  const before = getList.mock.calls.length;
  await user.click(first!);
  await user.click(await screen.findByRole("button", { name: "삭제" }));
  await user.click(await screen.findByRole("button", { name: "확인", hidden: true }));

  await waitFor(() => expect(deleteMany).toHaveBeenCalledTimes(1));
  // useDeleteMany의 onSettled가 getList 쿼리를 무효화해야 다시 읽는다.
  await waitFor(() => expect(getList.mock.calls.length).toBeGreaterThan(before));
  await waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull());
});
