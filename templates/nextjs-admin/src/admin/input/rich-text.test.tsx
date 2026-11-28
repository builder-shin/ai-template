// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { generateHTML, type JSONContent } from "@tiptap/core";
import {
  memoryDataProvider,
  renderAdmin,
  renderAdminApp,
} from "../../../scripts/test/admin-render";
import {
  DefaultEditorOptions,
  Edit,
  Form,
  InPlaceEditor,
  RecordContextProvider,
  ResourceContextProvider,
  RichTextField,
  Resource,
  RichTextInput,
  SaveButton,
  Show,
  SimpleForm,
  testDataProvider,
  TextInput,
  type RaRecord,
} from "..";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** 폼 하나에 RichTextInput을 그리고 저장한 값을 돌려받는다. */
function renderRichText(record: Record<string, unknown> = {}) {
  const onSubmit = vi.fn();
  renderAdmin(
    <Form record={record} onSubmit={onSubmit}>
      <RichTextInput source="body" />
      <SaveButton />
    </Form>,
  );
  return { onSubmit, user: userEvent.setup() };
}

const editorOf = () => screen.getByRole("textbox", { name: "Body" });

async function save(user: ReturnType<typeof userEvent.setup>, onSubmit: ReturnType<typeof vi.fn>) {
  await user.click(screen.getByRole("button", { name: "저장" }));
  await waitFor(() => expect(onSubmit).toHaveBeenCalled());
  return onSubmit.mock.calls[0]?.[0] as { body: string };
}

it("RichTextInput은 굵게 버튼을 누르면 <strong>이 든 HTML을 저장한다", async () => {
  const { onSubmit, user } = renderRichText({ body: "<p>Hello</p>" });
  const editor = editorOf();
  await waitFor(() => expect(editor.textContent).toBe("Hello"));

  await user.click(editor);
  await user.keyboard("{Control>}a{/Control}");
  await user.click(screen.getByRole("button", { name: "굵게" }));

  expect((await save(user, onSubmit)).body).toBe("<p><strong>Hello</strong></p>");
});

it("RichTextInput의 HTML을 RichTextField로 보이면 붙여 넣은 script가 없다", async () => {
  const { onSubmit, user } = renderRichText();
  const editor = editorOf();
  await user.click(editor);
  const html = '<p>hi</p><script>alert(1)</script><img src="x.png" onerror="alert(2)">';
  fireEvent.paste(editor, {
    clipboardData: {
      types: ["text/html", "text/plain"],
      getData: (type: string) => ({ "text/html": html, "text/plain": "hi" })[type] ?? "",
    },
  });
  await waitFor(() => expect(editor.textContent).toContain("hi"));
  const { body } = await save(user, onSubmit);
  // 붙여 넣은 이미지는 남고 script·이벤트 속성은 편집기 스키마가 버린다.
  expect(body).toContain('<img src="x.png"');
  cleanup();

  renderAdmin(
    <RecordContextProvider value={{ id: 1, body }}>
      <RichTextField source="body" />
    </RecordContextProvider>,
  );
  const section = document.querySelector("section.ra-rich-text");
  expect(section?.textContent).toContain("hi");
  expect(section?.querySelector("script")).toBeNull();
  expect(section?.innerHTML).not.toMatch(/onerror|alert/);
});

it("Tiptap 서식(정렬·글자색·형광펜·밑줄·이미지)은 RichTextField에서도 남는다", () => {
  const extensions = DefaultEditorOptions.extensions ?? [];
  const text = (value: string, marks: NonNullable<JSONContent["marks"]>) => ({
    type: "text",
    text: value,
    marks,
  });
  const html = generateHTML(
    {
      type: "doc",
      content: [
        {
          type: "paragraph",
          attrs: { textAlign: "center" },
          content: [
            text("red", [{ type: "textStyle", attrs: { color: "var(--color-text-red)" } }]),
            text("mark", [
              { type: "highlight", attrs: { color: "var(--color-background-yellow)" } },
            ]),
            text("under", [{ type: "underline" }]),
            { type: "image", attrs: { src: "/files/1.png", width: 120 } },
          ],
        },
      ],
    },
    extensions,
  );
  renderAdmin(
    <RecordContextProvider value={{ id: 1, body: html }}>
      <RichTextField source="body" />
    </RecordContextProvider>,
  );
  const section = document.querySelector("section.ra-rich-text") as HTMLElement;
  const paragraph = section.querySelector("p") as HTMLElement;
  expect(paragraph.style.textAlign).toBe("center");
  expect((section.querySelector("span") as HTMLElement).style.color).toBe("var(--color-text-red)");
  expect((section.querySelector("mark") as HTMLElement).style.backgroundColor).toBe(
    "var(--color-background-yellow)",
  );
  expect(section.querySelector("u")?.textContent).toBe("under");
  expect(section.querySelector("img")?.getAttribute("src")).toBe("/files/1.png");
});

it("LevelSelect로 제목 2를 고르면 <h2>가 된다", async () => {
  const { onSubmit, user } = renderRichText({ body: "<p>Title</p>" });
  const editor = editorOf();
  await waitFor(() => expect(editor.textContent).toBe("Title"));
  await user.click(editor);

  await user.click(screen.getByRole("combobox", { name: "문단 수준 고르기" }));
  await user.click(await screen.findByRole("option", { name: "제목 2", hidden: true }));

  // StarterKit 3의 TrailingNode가 제목 뒤에 빈 문단을 둔다(react-admin과 같다).
  expect((await save(user, onSubmit)).body).toBe("<h2>Title</h2><p></p>");
});

it("RichTextInput은 disabled면 편집기와 툴바를 잠근다", async () => {
  renderAdmin(
    <Form record={{ body: "<p>Hi</p>" }}>
      <RichTextInput source="body" disabled />
    </Form>,
  );
  await waitFor(() => expect(editorOf().getAttribute("contenteditable")).toBe("false"));
  const toolbar = screen.getByRole("toolbar");
  expect(within(toolbar).getByRole("button", { name: "굵게" }).getAttribute("aria-disabled")).toBe(
    "true",
  );
});

function renderInPlace(record: RaRecord, update = vi.fn()) {
  const dataProvider = testDataProvider({
    update: (resource, params) => {
      update(resource, params);
      return Promise.resolve({ data: params.data as never });
    },
  });
  renderAdmin(
    <ResourceContextProvider value="posts">
      <RecordContextProvider value={record}>
        <InPlaceEditor source="title" />
      </RecordContextProvider>
    </ResourceContextProvider>,
    { dataProvider },
  );
  return { update, user: userEvent.setup() };
}

it("InPlaceEditor는 눌러 편집하고 Enter에 update를 부르며 Esc면 부르지 않는다", async () => {
  const { update, user } = renderInPlace({ id: 1, title: "Hello" });

  await user.click(screen.getByText("Hello"));
  const input = screen.getByRole("textbox");
  await user.type(input, " world{Enter}");
  await waitFor(() =>
    expect(update).toHaveBeenCalledWith(
      "posts",
      expect.objectContaining({ id: 1, data: { id: 1, title: "Hello world" } }),
    ),
  );
  // pessimistic 성공 뒤 읽기로 돌아온다. 레코드는 RecordContext가 다시 줄 때 바뀐다.
  await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());

  update.mockClear();
  await user.click(screen.getByText("Hello"));
  await user.type(screen.getByRole("textbox"), " again{Escape}");
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(update).not.toHaveBeenCalled();
});

it("InPlaceEditor는 바깥을 누르면 저장하고 바뀐 값이 없으면 update를 부르지 않는다", async () => {
  const { update, user } = renderInPlace({ id: 1, title: "Hello" });

  await user.click(screen.getByText("Hello"));
  await user.click(document.body);
  await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  expect(update).not.toHaveBeenCalled();

  await user.click(screen.getByText("Hello"));
  await user.type(screen.getByRole("textbox"), "!");
  await user.click(document.body);
  await waitFor(() =>
    expect(update).toHaveBeenCalledWith(
      "posts",
      expect.objectContaining({ data: { id: 1, title: "Hello!" } }),
    ),
  );
});

it("InPlaceEditor는 undoable인데 notifyOnSuccess가 없으면 오류를 낸다", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  renderAdmin(
    <RecordContextProvider value={{ id: 1, title: "Hello" }}>
      <InPlaceEditor source="title" mutationMode="undoable" />
    </RecordContextProvider>,
  );
  await waitFor(() =>
    expect(String(error.mock.calls.flat().map(String))).toContain(
      "InPlaceEditor requires notifyOnSuccess to be true when mutationMode is undoable",
    ),
  );
  expect(screen.queryByText("Hello")).toBeNull();
});

it("RichTextInput 문서 예제: 글 수정 화면에서 본문을 굵게 바꿔 저장한다", async () => {
  const PostEdit = () => (
    <Edit mutationMode="pessimistic">
      <SimpleForm>
        <TextInput source="title" />
        <RichTextInput source="body" />
      </SimpleForm>
    </Edit>
  );
  const dataProvider = memoryDataProvider({
    posts: [{ id: 1, title: "Hello", body: "<p>World</p>" }],
  });
  const update = vi.spyOn(dataProvider, "update");
  renderAdminApp(<Resource name="posts" edit={PostEdit} list={() => <p>posts list</p>} />, {
    dataProvider,
    path: "/posts/1",
  });
  const user = userEvent.setup();
  // posts 리소스의 앱 문구가 body 라벨을 "본문"으로 번역한다.
  const editor = await screen.findByRole("textbox", { name: "본문" });
  await waitFor(() => expect(editor.textContent).toBe("World"));
  expect(screen.getByRole("toolbar", { name: "서식 도구" })).toBeTruthy();

  await user.click(editor);
  await user.keyboard("{Control>}a{/Control}");
  await user.click(screen.getByRole("button", { name: "굵게" }));
  await user.click(screen.getByRole("button", { name: "저장" }));
  await waitFor(() =>
    expect(update).toHaveBeenCalledWith(
      "posts",
      expect.objectContaining({
        data: expect.objectContaining({ body: "<p><strong>World</strong></p>" }),
      }),
    ),
  );
});

it("InPlaceEditor 문서 예제: 고객 화면에서 전화번호를 눌러 고치고 Enter로 저장한다", async () => {
  // 문서의 AvatarField·CustomerActions·MUI Stack은 앱 부품이라 뺐다.
  const CustomerShow = () => (
    <Show>
      <InPlaceEditor source="phone" />
      <InPlaceEditor source="email" />
    </Show>
  );
  const dataProvider = memoryDataProvider({
    customers: [{ id: 1, phone: "555-0100", email: "jane@example.com" }],
  });
  const update = vi.spyOn(dataProvider, "update");
  renderAdminApp(<Resource name="customers" show={CustomerShow} />, {
    dataProvider,
    path: "/customers/1/show",
  });
  const user = userEvent.setup();

  await user.click(await screen.findByText("555-0100"));
  const input = screen.getByRole("textbox");
  await user.clear(input);
  await user.type(input, "555-0199{Enter}");
  await waitFor(() =>
    expect(update).toHaveBeenCalledWith(
      "customers",
      expect.objectContaining({ id: 1, data: expect.objectContaining({ phone: "555-0199" }) }),
    ),
  );
  expect(await screen.findByText("555-0199")).toBeTruthy();
  expect(screen.getByText("jane@example.com")).toBeTruthy();
});
