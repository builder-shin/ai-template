// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import {
  createI18nProvider,
  memoryDataProvider,
  renderAdmin,
} from "../../../scripts/test/admin-render";
import {
  CloneButton,
  Confirm,
  CreateButton,
  DataTable,
  DeleteButton,
  EditButton,
  List,
  ListContextProvider,
  PrevNextButtons,
  RecordContextProvider,
  RefreshButton,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  BulkActionsToolbar,
  SelectAllButton,
  SkipNavigationButton,
  SortButton,
  ToggleThemeButton,
  useGetList,
  useListController,
  useLocation,
  useRecordSelection,
  type DataProvider,
  type I18nProvider,
} from "..";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const rows = () => [
  { id: 1, title: "첫 글" },
  { id: 2, title: "둘째 글" },
  { id: 3, title: "셋째 글" },
];

function Where() {
  const { pathname, search, state } = useLocation();
  return <p data-testid="where">{JSON.stringify({ pathname, search, state })}</p>;
}
const where = () => JSON.parse(screen.getByTestId("where").textContent!);

function setup(
  ui: ReactNode,
  {
    dataProvider = memoryDataProvider({ posts: rows() }),
    i18nProvider,
    path = "/posts",
  }: { dataProvider?: DataProvider; i18nProvider?: I18nProvider; path?: string } = {},
) {
  renderAdmin(
    <ResourceDefinitionContextProvider
      definitions={{
        posts: { name: "posts", hasList: true, hasCreate: true, hasEdit: true, hasShow: true },
      }}
    >
      <ResourceContextProvider value="posts">
        {ui}
        <Where />
      </ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    { dataProvider, initialEntries: [path], ...(i18nProvider ? { i18nProvider } : {}) },
  );
  return { dataProvider, user: userEvent.setup() };
}

it("기본 버튼은 ra 아이콘을 그린다", async () => {
  setup(
    <>
      <CreateButton />
      <CreateButton icon={false} label="아이콘 없음" />
    </>,
  );
  const link = await screen.findByRole("link", { name: "만들기" });
  expect(link.querySelector("svg.lucide-plus")).toBeTruthy();
  expect(screen.getByRole("link", { name: "아이콘 없음" }).querySelector("svg")).toBeNull();
});

it("ToggleThemeButton은 해·달 아이콘을 그리고 글자 ☀/☾가 없다", async () => {
  const { user } = setup(<ToggleThemeButton />);
  const button = screen.getByRole("button", { name: "라이트·다크 모드 전환" });
  expect(button.querySelector("svg.lucide-moon")).toBeTruthy();
  expect(button.textContent).not.toMatch(/[☀☾]/);

  await user.click(button);
  expect(button.querySelector("svg.lucide-sun")).toBeTruthy();
});

it("CloneButton은 id를 뺀 레코드를 생성 화면으로 넘긴다", async () => {
  // react-admin 5.15.7처럼 레코드는 ?source=로, _scrollToTop은 state로 싣는다.
  const { user } = setup(
    <RecordContextProvider value={{ id: 7, title: "복제할 글" }}>
      <CloneButton />
    </RecordContextProvider>,
  );
  await user.click(screen.getByRole("link", { name: "복제" }));

  const { pathname, search, state } = where();
  expect(pathname).toBe("/posts/create");
  expect(JSON.parse(new URLSearchParams(search).get("source")!)).toEqual({ title: "복제할 글" });
  expect(state).toEqual({ _scrollToTop: true });
});

function Count() {
  const { total } = useGetList("posts");
  return <p>{`총 ${total ?? "-"}`}</p>;
}

it("RefreshButton은 목록 쿼리를 다시 부른다", async () => {
  const dataProvider = memoryDataProvider({ posts: rows() });
  const getList = vi.spyOn(dataProvider, "getList");
  const { user } = setup(
    <>
      <Count />
      <RefreshButton />
    </>,
    { dataProvider },
  );
  await screen.findByText("총 3");
  expect(getList).toHaveBeenCalledTimes(1);

  await user.click(screen.getByRole("button", { name: "새로고침" }));
  await waitFor(() => expect(getList).toHaveBeenCalledTimes(2));
});

it("PrevNextButtons는 현재 위치와 다음 레코드 링크를 보인다", async () => {
  setup(
    <RecordContextProvider value={{ id: 2, title: "둘째 글" }}>
      <PrevNextButtons />
    </RecordContextProvider>,
  );
  expect(await screen.findByText("2 / 3")).toBeTruthy();
  const nav = screen.getByRole("navigation");
  expect(nav.querySelector('a[aria-label="이전 페이지로 이동"]')?.getAttribute("href")).toBe(
    "/posts/1",
  );
  expect(nav.querySelector('a[aria-label="다음 페이지로 이동"]')?.getAttribute("href")).toBe(
    "/posts/3",
  );
});

function SortedTitles() {
  const list = useListController({ resource: "posts" });
  return (
    <ListContextProvider value={list}>
      <SortButton fields={["id", "title"]} />
      <p data-testid="sort">{`${list.sort.field} ${list.sort.order}`}</p>
    </ListContextProvider>
  );
}

it("SortButton은 고른 필드로 setSort하고 같은 필드를 다시 고르면 방향을 바꾼다", async () => {
  const { user } = setup(<SortedTitles />);
  const sort = () => screen.getByTestId("sort").textContent;
  await waitFor(() => expect(sort()).toBe("id ASC"));

  await user.click(screen.getByRole("button", { name: "id 오름차순 정렬" }));
  // 지금 필드는 반대 방향을, 다른 필드는 오름차순을 보인다.
  expect(await screen.findByRole("menuitemradio", { name: "Id 내림차순" })).toBeTruthy();
  await user.click(screen.getByRole("menuitemradio", { name: "제목 오름차순" }));
  await waitFor(() => expect(sort()).toBe("title ASC"));

  await user.click(screen.getByRole("button", { name: "제목 오름차순 정렬" }));
  await user.click(await screen.findByRole("menuitemradio", { name: "제목 내림차순" }));
  await waitFor(() => expect(sort()).toBe("title DESC"));
});

it("SelectAllButton은 onSelectAll을 부르고 모두 고르면 숨는다", async () => {
  const { user } = setup(
    <List actions={false} perPage={2}>
      {/* react-admin처럼 BulkActionsToolbar가 SelectAllButton을 기본으로 둔다(M2 Task 15). */}
      <DataTable bulkActionsToolbar={<BulkActionsToolbar selectAllButton={<SelectAllButton />} />}>
        <DataTable.Col source="title" />
      </DataTable>
    </List>,
  );
  const checkboxes = await screen.findAllByRole("checkbox", { name: "이 행 선택" });
  await user.click(checkboxes[0]!);
  // 이 쪽을 다 고르기 전에는 보이지 않는다.
  expect(screen.queryByRole("button", { name: "모두 선택" })).toBeNull();
  await user.click(checkboxes[1]!);

  await user.click(await screen.findByRole("button", { name: "모두 선택" }));
  expect(await screen.findByText("3개 선택됨")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "모두 선택" })).toBeNull();
});

it("EditButton은 scrollToTop이면 _scrollToTop state로 이동한다", async () => {
  const { user } = setup(
    <RecordContextProvider value={{ id: 1 }}>
      <EditButton />
      <EditButton scrollToTop={false} label="그대로 수정" />
    </RecordContextProvider>,
  );
  await user.click(await screen.findByRole("link", { name: "수정" }));
  expect(where()).toMatchObject({ pathname: "/posts/1", state: { _scrollToTop: true } });

  await user.click(screen.getByRole("link", { name: "그대로 수정" }));
  expect(where().state).toBeNull();
});

it("CreateButton은 scrollToTop이면 _scrollToTop state로 이동한다", async () => {
  const { user } = setup(
    <>
      <CreateButton />
      <CreateButton
        scrollToTop={false}
        label="그대로 만들기"
        to={{ pathname: "/posts/create", search: "?a=1" }}
      />
    </>,
  );
  await user.click(await screen.findByRole("link", { name: "만들기" }));
  expect(where()).toMatchObject({ pathname: "/posts/create", state: { _scrollToTop: true } });

  await user.click(screen.getByRole("link", { name: "그대로 만들기" }));
  expect(where()).toMatchObject({ pathname: "/posts/create", search: "?a=1", state: null });
});

function OtherSelection() {
  const [selected, { select }] = useRecordSelection({ resource: "posts", storeKey: "other" });
  return (
    <button
      type="button"
      onClick={() => select([1, 2])}
    >{`다른 선택 ${selected.join(",")}`}</button>
  );
}

it("DeleteButton은 삭제 뒤 모든 store에서 선택을 푼다", async () => {
  const { user } = setup(
    <>
      <OtherSelection />
      <RecordContextProvider value={{ id: 1, title: "첫 글" }}>
        <DeleteButton mutationMode="pessimistic" redirect={false} />
      </RecordContextProvider>
    </>,
  );
  await user.click(screen.getByRole("button", { name: "다른 선택" }));
  expect(screen.getByRole("button", { name: "다른 선택 1,2" })).toBeTruthy();

  await user.click(await screen.findByRole("button", { name: "삭제" }));
  await user.click(await screen.findByRole("button", { name: "확인", hidden: true }));
  expect(await screen.findByRole("button", { name: "다른 선택 2" })).toBeTruthy();
});

it("Confirm은 번역 키를 한 번만 번역하고 loading이면 확인은 끄고 취소는 무시한다", async () => {
  // 번역 결과가 다시 키처럼 보여도 그대로 둬야 한다.
  const messages: Record<string, string> = { "t.title": "t.again", "t.again": "두 번 번역됨" };
  const base = createI18nProvider();
  const i18nProvider: I18nProvider = {
    ...base,
    translate: (key, options) => messages[key] ?? base.translate(key, options),
  };
  const onClose = vi.fn();
  const { user } = setup(
    <>
      <RecordContextProvider value={{ id: 1 }}>
        <DeleteButton mutationMode="pessimistic" confirmTitle="t.title" />
      </RecordContextProvider>
      <Confirm
        isOpen
        loading
        title="t.title"
        content="내용"
        onConfirm={vi.fn()}
        onClose={onClose}
      />
    </>,
    { i18nProvider },
  );
  await user.click(await screen.findByRole("button", { name: "삭제" }));
  await waitFor(() => expect(screen.getAllByText("t.again")).toHaveLength(2));
  expect(screen.queryByText("두 번 번역됨")).toBeNull();

  const [, loadingDialog] = screen.getAllByRole("alertdialog", { hidden: true });
  const buttons = loadingDialog!.querySelectorAll("button");
  const confirm = [...buttons].find((button) => button.textContent?.includes("확인"))!;
  expect(confirm.getAttribute("aria-disabled")).toBe("true");
  await user.click([...buttons].find((button) => button.textContent === "취소")!);
  expect(onClose).not.toHaveBeenCalled();
});

it("SkipNavigationButton은 포커스를 받을 때만 보이고 누르면 main-content로 간다", async () => {
  const { user } = setup(
    <>
      <SkipNavigationButton />
      <main id="main-content">본문</main>
    </>,
  );
  const hidden = screen.getByRole("button", { name: "본문으로 건너뛰기" });
  const wrapper = hidden.parentElement;
  await user.tab();
  const shown = screen.getByRole("button", { name: "본문으로 건너뛰기" });
  expect(shown.parentElement).not.toBe(wrapper);
  expect(document.activeElement).toBe(shown);

  const focus = vi.spyOn(document.getElementById("main-content")!, "focus");
  await user.click(shown);
  expect(focus).toHaveBeenCalled();
});
