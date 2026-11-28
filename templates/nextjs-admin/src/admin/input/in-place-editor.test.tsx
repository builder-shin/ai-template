// @vitest-environment jsdom
// InPlaceEditor 옵션과 RichTextInput 검증(M2 Task 11 리뷰 m5).
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAdmin } from "../../../scripts/test/admin-render";
import {
  Form,
  InPlaceEditor,
  Notification,
  RecordContextProvider,
  required,
  ResourceContextProvider,
  RichTextInput,
  SaveButton,
  testDataProvider,
  type InPlaceEditorProps,
} from "..";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderInPlace(props: InPlaceEditorProps = {}, fail = false) {
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  const update = vi.fn();
  const dataProvider = testDataProvider({
    update: (resource, params) => {
      update(resource, params);
      return fail
        ? Promise.reject(new Error("저장 실패"))
        : Promise.resolve({ data: params.data as never });
    },
  });
  renderAdmin(
    <ResourceContextProvider value="posts">
      <RecordContextProvider value={{ id: 1, title: "Hello" }}>
        <InPlaceEditor source="title" {...props} />
      </RecordContextProvider>
      <Notification />
    </ResourceContextProvider>,
    { dataProvider },
  );
  return { update, user: userEvent.setup() };
}

it("InPlaceEditor showButtons는 저장·취소 버튼을 보이고 취소는 update를 부르지 않는다", async () => {
  const { update, user } = renderInPlace({ showButtons: true });
  await user.click(screen.getByText("Hello"));
  await user.type(screen.getByRole("textbox"), "!");
  await user.click(screen.getByRole("button", { name: "취소" }));
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(update).not.toHaveBeenCalled();

  await user.click(screen.getByText("Hello"));
  await user.type(screen.getByRole("textbox"), "?");
  await user.click(screen.getByRole("button", { name: "저장" }));
  await waitFor(() =>
    expect(update).toHaveBeenCalledWith(
      "posts",
      expect.objectContaining({ data: { id: 1, title: "Hello?" } }),
    ),
  );
});

it("InPlaceEditor cancelOnBlur는 바깥을 누르면 저장하지 않고 읽기로 돌아간다", async () => {
  const { update, user } = renderInPlace({ cancelOnBlur: true });
  await user.click(screen.getByText("Hello"));
  await user.type(screen.getByRole("textbox"), "!");
  await user.click(document.body);
  await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  expect(update).not.toHaveBeenCalled();
});

it("InPlaceEditor notifyOnSuccess는 저장 뒤 수정 알림을 보인다", async () => {
  const { user } = renderInPlace({ notifyOnSuccess: true });
  await user.click(screen.getByText("Hello"));
  await user.type(screen.getByRole("textbox"), "!{Enter}");
  expect(await screen.findAllByText("1개 항목을 수정했습니다")).not.toHaveLength(0);
});

it("InPlaceEditor는 저장이 실패하면 오류 알림을 보이고 읽기로 돌아간다", async () => {
  // ra-core는 실패한 mutation 오류를 console.error로 남긴다. 기대한 오류라 숨긴다.
  const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const { user } = renderInPlace({}, true);
  await user.click(screen.getByText("Hello"));
  await user.type(screen.getByRole("textbox"), "!{Enter}");
  expect(await screen.findAllByText("서버 통신 오류")).not.toHaveLength(0);
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.getByText("Hello")).toBeTruthy();
  expect(error).toHaveBeenCalledWith(expect.objectContaining({ message: "저장 실패" }));
});

it("RichTextInput은 검증 오류를 칸 아래에 보인다", async () => {
  renderAdmin(
    <Form record={{ body: "" }} onSubmit={vi.fn()}>
      <RichTextInput source="body" validate={required()} />
      <SaveButton alwaysEnable />
    </Form>,
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "저장" }));
  // Astryx는 같은 문구를 assertive 알림 영역에도 잠시 읽어 주므로 칸 안에서만 찾는다.
  const field = document.querySelector<HTMLElement>(".ra-input.RaRichTextInput-root")!;
  expect(await within(field).findByText("필수 항목")).toBeTruthy();
  // rich-text.css가 오류 테두리를 거는 자리(.ra-input.RaRichTextInput-root:has(.astryx-field-status))다.
  expect(field.querySelector(".astryx-field-status")).toBeTruthy();
});
