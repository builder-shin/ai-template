// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { createI18nProvider, renderAdmin } from "../../../scripts/test/admin-render";
import {
  Create,
  Edit,
  HttpError,
  Notification,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  Show,
  SimpleForm,
  SimpleShowLayout,
  testDataProvider,
  TextField,
  TextInput,
  useLocation,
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
const messages: Record<string, string> = {
  "resources.posts.name": "글",
  "resources.posts.fields.title": "제목",
};
const base = createI18nProvider();
const i18nProvider: I18nProvider = {
  ...base,
  translate: (key, options) => messages[key] ?? base.translate(key, options),
};

const post = { id: 1, title: "첫 글" };

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

function setup(ui: ReactNode, dataProvider: Partial<DataProvider> = {}) {
  const getOne = vi.fn(async () => ({ data: post }));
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
    {
      dataProvider: testDataProvider({ getOne, ...dataProvider } as never),
      i18nProvider,
      initialEntries: ["/posts/1"],
    },
  );
  return { getOne, user: userEvent.setup() };
}

const where = () => screen.getByTestId("where").textContent;

const editForm = (props: Record<string, unknown> = {}) => (
  <Edit id={1} {...props}>
    <SimpleForm>
      <TextInput source="title" />
    </SimpleForm>
  </Edit>
);

it("Show는 getOne 결과를 SimpleShowLayout의 라벨과 함께 보이고 EditButton을 둔다", async () => {
  const { getOne } = setup(
    <Show id={1}>
      <SimpleShowLayout>
        <TextField source="title" />
      </SimpleShowLayout>
    </Show>,
  );

  expect(await screen.findByText("첫 글")).toBeTruthy();
  expect(getOne).toHaveBeenCalledWith("posts", expect.objectContaining({ id: 1 }));
  expect(screen.getByText("제목")).toBeTruthy();
  expect(screen.getByRole("link", { name: "수정" }).getAttribute("href")).toBe("/posts/1");
});

// ra-core는 폼 값 전체와 previousData를 넘긴다. 바뀐 값만 보내는 일은 dataProvider(jsonapi.ts)가 한다.
it("Edit는 폼 값과 previousData를 update에 넘기고 기본 undoable이라 알림이 끝난 뒤 저장한다", async () => {
  const update = vi.fn(async () => ({ data: { id: 1, title: "새 제목" } }));
  setup(
    <>
      {editForm()}
      <Notification />
    </>,
    { update } as never,
  );
  const input = await screen.findByDisplayValue("첫 글");
  fireEvent.change(input, { target: { value: "새 제목" } });

  vi.useFakeTimers();
  // jsdom 문서는 포커스가 없어 Astryx가 자동 숨김 타이머를 멈춘다.
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  await act(() => vi.advanceTimersByTimeAsync(0));

  expect(where()).toBe("/posts");
  expect(screen.getAllByText("1개 항목을 수정했습니다").length).toBeGreaterThan(0);
  expect(update).not.toHaveBeenCalled();
  await act(async () => {
    vi.advanceTimersByTime(defaultAutoHideDuration);
  });

  expect(update).toHaveBeenCalledTimes(1);
  expect(update).toHaveBeenCalledWith("posts", {
    id: 1,
    data: { id: 1, title: "새 제목" },
    previousData: post,
    meta: undefined,
  });
});

it("Edit에서 서버 검증 오류가 오면 그 필드 아래에 문구를 보인다", async () => {
  // ra-core useDataProvider는 개발 모드에서 거절된 요청을 console.error로 남긴다.
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const update = vi.fn(async () => {
    throw new HttpError("invalid", 422, { errors: { title: "이미 있는 제목입니다" } });
  });
  const { user } = setup(editForm({ mutationMode: "pessimistic" }), { update } as never);
  const input = await screen.findByDisplayValue("첫 글");
  await user.clear(input);
  await user.type(input, "새 제목");
  await user.click(screen.getByRole("button", { name: "저장" }));

  expect(await screen.findByText("이미 있는 제목입니다")).toBeTruthy();
  expect(update).toHaveBeenCalledTimes(1);
  expect(where()).toBe("/posts/1");
  expect(error).toHaveBeenCalledWith(expect.objectContaining({ status: 422 }));
  error.mockRestore();
});

it("Create는 저장 뒤 편집 화면으로 간다", async () => {
  const create = vi.fn(async () => ({ data: { id: 7, title: "새 글" } }));
  const { user } = setup(
    <Create>
      <SimpleForm>
        <TextInput source="title" />
      </SimpleForm>
    </Create>,
    { create } as never,
  );
  await user.type(await screen.findByRole("textbox", { name: "제목" }), "새 글");
  await user.click(screen.getByRole("button", { name: "저장" }));

  await waitFor(() => expect(where()).toBe("/posts/7"));
  expect(create).toHaveBeenCalledWith(
    "posts",
    expect.objectContaining({ data: { title: "새 글" } }),
  );
});

it("SaveButton은 바뀐 값이 없으면 꺼져 있다", async () => {
  const { user } = setup(editForm());
  const input = await screen.findByDisplayValue("첫 글");
  // Astryx Button은 native disabled 대신 aria-disabled를 단다.
  const disabled = () => screen.getByRole("button", { name: "저장" }).getAttribute("aria-disabled");
  expect(disabled()).toBe("true");

  await user.type(input, "!");
  await waitFor(() => expect(disabled()).not.toBe("true"));
});
