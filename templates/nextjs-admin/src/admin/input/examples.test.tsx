// @vitest-environment jsdom
// 입력 부품의 react-admin 5.15.7 문서 첫 Usage 예제다(D4).
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import {
  memoryDataProvider,
  renderAdmin,
  renderAdminApp,
} from "../../../scripts/test/admin-render";
import {
  ArrayInput,
  AutocompleteArrayInput,
  AutocompleteInput,
  BooleanInput,
  CheckboxGroupInput,
  Create,
  DateInput,
  DateTimeInput,
  Edit,
  FileField,
  FileInput,
  Form,
  ImageField,
  ImageInput,
  NullableBooleanInput,
  NumberInput,
  PasswordInput,
  RadioButtonGroupInput,
  ReferenceArrayInput,
  ReferenceInput,
  required,
  Resource,
  RichTextInput,
  SelectArrayInput,
  SimpleForm,
  SimpleFormIterator,
  TextArrayInput,
  TextInput,
  TimeInput,
  TranslatableInputs,
} from "..";
import { defaultAutoHideDuration } from "../layout/keys";

afterEach(() => {
  vi.useRealTimers();
  cleanup();
  vi.restoreAllMocks();
});

const db = () => ({
  posts: [{ id: 123, title: "Lorem Ipsum", average_note: 4 }],
  users: [],
  emails: [],
});

/** 문서의 단독 입력 조각을 폼 안에 그린다. */
function renderInForm(ui: ReactNode, record: Record<string, unknown> = {}) {
  renderAdmin(<Form record={record}>{ui}</Form>);
  return userEvent.setup();
}

/** 문서의 Create·Edit 화면을 리소스 하나로 그린다. */
function renderPage(name: string, page: "create" | "edit", ui: () => ReactNode, path: string) {
  const dataProvider = memoryDataProvider(db());
  renderAdminApp(<Resource name={name} {...{ [page]: ui }} list={() => <p>{name} list</p>} />, {
    dataProvider,
    path,
  });
  return { dataProvider, user: userEvent.setup() };
}

it("BooleanInput 문서 예제: Commentable 스위치를 켜고 끈다", async () => {
  const user = renderInForm(<BooleanInput label="Commentable" source="commentable" />);
  const toggle = screen.getByRole("switch", { name: "Commentable" }) as HTMLInputElement;

  expect(toggle.checked).toBe(false);
  await user.click(toggle);
  expect(toggle.checked).toBe(true);
});

it("CheckboxGroupInput 문서 예제: 역할 네 개를 체크박스로 보인다", () => {
  renderInForm(
    <CheckboxGroupInput
      source="roles"
      choices={[
        { id: "admin", name: "Admin" },
        { id: "u001", name: "Editor" },
        { id: "u002", name: "Moderator" },
        { id: "u003", name: "Reviewer" },
      ]}
    />,
    { roles: ["u001"] },
  );

  expect(screen.getByRole("group", { name: /Roles/ })).toBeTruthy();
  expect((screen.getByRole("checkbox", { name: "Editor" }) as HTMLInputElement).checked).toBe(true);
  for (const name of ["Admin", "Moderator", "Reviewer"])
    expect((screen.getByRole("checkbox", { name }) as HTMLInputElement).checked).toBe(false);
});

it("DateInput 문서 예제: ISO 값을 지역 날짜로 보인다", () => {
  renderInForm(<DateInput source="published_at" />, { published_at: "2026-03-04" });
  expect(screen.getByRole("combobox", { name: /Published at/ })).toBeTruthy();
  expect(screen.getByDisplayValue(/2026.*3.*4/)).toBeTruthy();
});

it("DateTimeInput 문서 예제: 날짜와 시간 칸을 보인다", () => {
  renderInForm(<DateTimeInput source="published_at" />, { published_at: "2026-03-04T15:20" });
  expect(screen.getByDisplayValue(/2026.*3.*4/)).toBeTruthy();
  expect(screen.getByRole("textbox", { name: "Published at 시간" })).toBeTruthy();
});

it("NullableBooleanInput 문서 예제: 빈 값·아니요·예 세 선택지를 보인다", async () => {
  const user = renderInForm(<NullableBooleanInput label="Commentable" source="commentable" />);
  await user.click(screen.getByRole("combobox", { name: /Commentable/ }));

  const options = await screen.findAllByRole("option", { hidden: true });
  expect(options.map((option) => option.textContent?.trim())).toEqual(["", "아니요", "예"]);
});

it("NumberInput 문서 예제: average_note를 숫자로 고쳐 저장한다", async () => {
  const PostEdit = () => (
    <Edit>
      <SimpleForm>
        <TextInput source="title" />
        <NumberInput source="average_note" validate={[required()]} />
      </SimpleForm>
    </Edit>
  );
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  const { dataProvider, user } = renderPage("posts", "edit", PostEdit, "/posts/123");
  const update = vi.spyOn(dataProvider, "update");
  const note = await screen.findByRole("spinbutton", { name: /Average note/ });

  expect((note as HTMLInputElement).value).toBe("4");
  await user.clear(note);
  await user.type(note, "4.5");
  await user.tab();
  // Edit 기본 undoable이라 알림이 닫히는 defaultAutoHideDuration 뒤에 update를 부른다.
  vi.useFakeTimers();
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  await act(() => vi.advanceTimersByTimeAsync(0));
  expect(screen.getByText("posts list")).toBeTruthy();
  expect(update).not.toHaveBeenCalled();
  await act(async () => {
    vi.advanceTimersByTime(defaultAutoHideDuration);
  });
  vi.useRealTimers();
  await waitFor(() =>
    expect(update).toHaveBeenCalledWith(
      "posts",
      expect.objectContaining({ data: expect.objectContaining({ average_note: 4.5 }) }),
    ),
  );
});

it("PasswordInput 문서 예제: 비밀번호는 가린 채 다른 입력과 함께 저장한다", async () => {
  const UserCreate = () => (
    <Create>
      <SimpleForm>
        <TextInput source="name" />
        <TextInput source="email" />
        <PasswordInput source="password" />
      </SimpleForm>
    </Create>
  );
  const { dataProvider, user } = renderPage("users", "create", UserCreate, "/users/create");
  const create = vi.spyOn(dataProvider, "create");

  await user.type(await screen.findByRole("textbox", { name: /이름/ }), "Ann");
  const password = screen.getByLabelText(/비밀번호/, { selector: "input" });
  expect(password.getAttribute("type")).toBe("password");
  await user.type(password, "pw");
  await user.click(screen.getByRole("button", { name: "저장" }));

  await waitFor(() =>
    expect(create).toHaveBeenCalledWith(
      "users",
      expect.objectContaining({ data: { name: "Ann", password: "pw" } }),
    ),
  );
});

it("RadioButtonGroupInput 문서 예제: 분류 세 개를 가로 라디오로 보인다", () => {
  renderInForm(
    <RadioButtonGroupInput
      source="category"
      choices={[
        { id: "tech", name: "Tech" },
        { id: "lifestyle", name: "Lifestyle" },
        { id: "people", name: "People" },
      ]}
    />,
  );
  const group = screen.getByRole("radiogroup", { name: /Category/ });

  expect(group.getAttribute("data-orientation")).toBe("horizontal");
  for (const name of ["Tech", "Lifestyle", "People"])
    expect(screen.getByRole("radio", { name })).toBeTruthy();
});

it("SelectArrayInput 문서 예제: 고른 역할 배열로 저장한다", async () => {
  const UserCreate = () => (
    <Create>
      <SimpleForm>
        <SelectArrayInput
          source="roles"
          choices={[
            { id: "admin", name: "Admin" },
            { id: "u001", name: "Editor" },
            { id: "u002", name: "Moderator" },
            { id: "u003", name: "Reviewer" },
          ]}
        />
      </SimpleForm>
    </Create>
  );
  const { dataProvider, user } = renderPage("users", "create", UserCreate, "/users/create");
  const create = vi.spyOn(dataProvider, "create");

  await user.click(await screen.findByRole("combobox", { name: /Roles/ }));
  await user.click(await screen.findByRole("option", { name: "Admin", hidden: true }));
  await user.click(screen.getByRole("option", { name: "Reviewer", hidden: true }));
  await user.keyboard("{Escape}");
  await user.click(screen.getByRole("button", { name: "저장" }));

  await waitFor(() =>
    expect(create).toHaveBeenCalledWith(
      "users",
      expect.objectContaining({ data: { roles: ["admin", "u003"] } }),
    ),
  );
});

it("TextArrayInput 문서 예제: 받는 사람 목록을 토큰으로 저장한다", async () => {
  const EmailCreate = () => (
    <Create>
      <SimpleForm>
        <TextArrayInput source="to" />
        <TextInput source="subject" />
        <TextInput source="body" multiline minRows={5} />
      </SimpleForm>
    </Create>
  );
  const { dataProvider, user } = renderPage("emails", "create", EmailCreate, "/emails/create");
  const create = vi.spyOn(dataProvider, "create");

  await user.type(await screen.findByRole("combobox", { name: /To/ }), "ann@example.com");
  await user.click(await screen.findByRole("option", { name: "ann@example.com", hidden: true }));
  await user.type(screen.getByRole("textbox", { name: /Subject/ }), "Hi");
  await user.click(screen.getByRole("button", { name: "저장" }));

  await waitFor(() =>
    expect(create).toHaveBeenCalledWith(
      "emails",
      expect.objectContaining({ data: { to: ["ann@example.com"], subject: "Hi" } }),
    ),
  );
});

it("TimeInput 문서 예제: Date 값을 HH:mm 시각으로 보인다", () => {
  renderInForm(<TimeInput source="published_at" />, {
    published_at: new Date(2026, 2, 4, 15, 20),
  });
  // ko-KR은 12시간제로 보인다.
  expect(screen.getByDisplayValue(/3:20/)).toBeTruthy();
});

it("AutocompleteInput 문서 예제: 글자를 입력해 Lifestyle을 고른다", async () => {
  const user = renderInForm(
    <AutocompleteInput
      source="category"
      choices={[
        { id: "tech", name: "Tech" },
        { id: "lifestyle", name: "Lifestyle" },
        { id: "people", name: "People" },
      ]}
    />,
  );
  await user.type(screen.getByRole("combobox", { name: /category/i }), "Life");
  expect(screen.queryByRole("option", { name: "Tech", hidden: true })).toBeNull();
  await user.click(await screen.findByRole("option", { name: "Lifestyle", hidden: true }));
  expect((await screen.findAllByText("Lifestyle")).length).toBeGreaterThan(0);
});

it("AutocompleteArrayInput 문서 예제: Editor를 골라 토큰으로 보인다", async () => {
  const user = renderInForm(
    <AutocompleteArrayInput
      source="roles"
      choices={[
        { id: "admin", name: "Admin" },
        { id: "u001", name: "Editor" },
        { id: "u002", name: "Moderator" },
        { id: "u003", name: "Reviewer" },
      ]}
    />,
  );
  await user.type(screen.getByRole("combobox", { name: /roles/i }), "Ed");
  await user.click(await screen.findByRole("option", { name: "Editor", hidden: true }));
  expect((await screen.findAllByText("Editor")).length).toBeGreaterThan(0);
});

it("ReferenceInput 문서 예제: 연락처 수정에서 회사 이름을 보인다", async () => {
  const dataProvider = memoryDataProvider({
    contacts: [{ id: 1, first_name: "Ada", last_name: "Lovelace", title: "CTO", company_id: 2 }],
    companies: [
      { id: 1, name: "Acme" },
      { id: 2, name: "Analytical Engines" },
    ],
  });
  const ContactEdit = () => (
    <Edit>
      <SimpleForm>
        <TextInput source="first_name" />
        <TextInput source="last_name" />
        <TextInput source="title" />
        <ReferenceInput source="company_id" reference="companies" />
      </SimpleForm>
    </Edit>
  );
  renderAdminApp(<Resource name="contacts" edit={ContactEdit} list={() => <p>list</p>} />, {
    dataProvider,
    path: "/contacts/1",
  });
  expect((await screen.findAllByText("Analytical Engines")).length).toBeGreaterThan(0);
});

it("ReferenceArrayInput 문서 예제: 글의 태그를 토큰으로 보인다", async () => {
  const dataProvider = memoryDataProvider({
    posts: [{ id: 1, title: "Hello", tags_ids: [1, 3] }],
    tags: [
      { id: 1, name: "react" },
      { id: 2, name: "vue" },
      { id: 3, name: "svelte" },
    ],
  });
  const PostEdit = () => (
    <Edit>
      <SimpleForm>
        <TextInput source="title" />
        <ReferenceArrayInput source="tags_ids" reference="tags" />
      </SimpleForm>
    </Edit>
  );
  renderAdminApp(<Resource name="posts" edit={PostEdit} list={() => <p>list</p>} />, {
    dataProvider,
    path: "/posts/1",
  });
  expect((await screen.findAllByText("react")).length).toBeGreaterThan(0);
  expect(screen.getAllByText("svelte").length).toBeGreaterThan(0);
  expect(screen.queryByText("vue")).toBeNull();
});

const order = {
  id: 1,
  date: "2022-08-30",
  customer: "John Doe",
  items: [
    { name: "Office Jeans", price: 45.99, quantity: 1 },
    { name: "Black Elegance Jeans", price: 69.99, quantity: 2 },
    { name: "Slim Fit Jeans", price: 55.99, quantity: 1 },
  ],
};

/** 문서의 OrderEdit을 orders 리소스로 그린다. */
function renderOrderEdit(OrderEdit: () => ReactNode) {
  const dataProvider = memoryDataProvider({ orders: [structuredClone(order)] });
  renderAdminApp(<Resource name="orders" edit={OrderEdit} list={() => <p>orders list</p>} />, {
    dataProvider,
    path: "/orders/1",
  });
  return { dataProvider, user: userEvent.setup() };
}

const textValues = () =>
  screen.getAllByRole("textbox").map((input) => (input as HTMLInputElement).value);

it("ArrayInput 문서 예제: 주문 항목을 한 줄씩 보이고 지운 결과를 저장한다", async () => {
  const OrderEdit = () => (
    <Edit>
      <SimpleForm>
        <TextInput source="customer" />
        <DateInput source="date" />
        <ArrayInput source="items">
          <SimpleFormIterator inline>
            <TextInput source="name" helperText={false} />
            <NumberInput source="price" helperText={false} />
            <NumberInput source="quantity" helperText={false} />
          </SimpleFormIterator>
        </ArrayInput>
      </SimpleForm>
    </Edit>
  );
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  const { dataProvider, user } = renderOrderEdit(OrderEdit);
  const update = vi.spyOn(dataProvider, "update");

  expect(await screen.findAllByRole("listitem")).toHaveLength(3);
  expect(textValues()).toEqual([
    "John Doe",
    "Office Jeans",
    "Black Elegance Jeans",
    "Slim Fit Jeans",
  ]);
  await user.click(screen.getAllByRole("button", { name: "제거" })[2]!);
  expect(screen.getAllByRole("listitem")).toHaveLength(2);

  // Edit 기본 undoable이라 알림이 닫히는 defaultAutoHideDuration 뒤에 update를 부른다.
  vi.useFakeTimers();
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  await act(() => vi.advanceTimersByTimeAsync(0));
  expect(screen.getByText("orders list")).toBeTruthy();
  await act(async () => {
    vi.advanceTimersByTime(defaultAutoHideDuration);
  });
  vi.useRealTimers();
  await waitFor(() =>
    expect(update).toHaveBeenCalledWith(
      "orders",
      expect.objectContaining({
        data: expect.objectContaining({ items: order.items.slice(0, 2) }),
      }),
    ),
  );
});

it("SimpleFormIterator 문서 예제: inline 항목 줄에 입력 세 개를 두고 항목을 더한다", async () => {
  const OrderEdit = () => (
    <Edit>
      <SimpleForm>
        <TextInput source="customer" />
        <DateInput source="date" />
        <ArrayInput source="items">
          <SimpleFormIterator inline>
            <TextInput source="name" helperText={false} />
            <NumberInput source="price" helperText={false} />
            <NumberInput source="quantity" helperText={false} />
          </SimpleFormIterator>
        </ArrayInput>
      </SimpleForm>
    </Edit>
  );
  const { user } = renderOrderEdit(OrderEdit);

  const rows = await screen.findAllByRole("listitem");
  expect(rows).toHaveLength(3);
  expect(within(rows[1]!).getAllByRole("spinbutton")).toHaveLength(2);
  await user.click(screen.getByRole("button", { name: "추가" }));
  expect(screen.getAllByRole("listitem")).toHaveLength(4);
  expect(textValues().at(-1)).toBe("");
});

it("TranslatableInputs 문서 예제: 로케일 탭마다 name·description을 보인다", async () => {
  const user = renderInForm(
    <TranslatableInputs locales={["en", "fr"]}>
      <TextInput source="name" />
      <RichTextInput source="description" />
    </TranslatableInputs>,
    {
      id: 1234,
      name: { en: "White trousers", fr: "Pantalon blanc" },
      description: {
        en: "Slim fit trousers for every day use",
        fr: "Pantalon ajusté pour un usage quotidien",
      },
    },
  );

  // defaultLocale이 없으면 화면 로케일(ko)을 고르므로 locales에 없는 동안 탭이 고르지 않은 채다.
  await user.click(screen.getByRole("tab", { name: "Fr" }));
  const panel = screen.getByRole("tabpanel");
  expect(panel.id).toBe("translatable-content-fr");
  const [name, description] = within(panel).getAllByRole("textbox");
  expect((name as HTMLInputElement).value).toBe("Pantalon blanc");
  await waitFor(() =>
    expect(description?.textContent).toBe("Pantalon ajusté pour un usage quotidien"),
  );
});

const attachments = [
  { title: "Invoice-2929-01-06.pdf", src: "https://example.com/uploads/invoice-2929-01-06.pdf" },
  { title: "export.pdf", src: "https://example.com/uploads/export.pdf" },
];
const pictures = [
  { title: "cat.png", src: "https://example.com/uploads/cat1234.png" },
  { title: "dog.png", src: "https://example.com/uploads/dog5678.png" },
];

it("FileInput 문서 예제: 첨부 파일마다 이름 링크를 미리보기로 보인다", () => {
  renderInForm(
    <FileInput source="attachments">
      <FileField source="src" title="title" />
    </FileInput>,
    { id: 123, attachments },
  );
  for (const { title, src } of attachments)
    expect(screen.getByRole("link", { name: title }).getAttribute("href")).toBe(src);
  expect(screen.getByText("업로드할 파일을 놓거나 클릭해서 선택하세요.")).toBeTruthy();
});

it("ImageInput 문서 예제: Related pictures 라벨과 그림 미리보기를 보인다", () => {
  renderInForm(
    <ImageInput source="pictures" label="Related pictures">
      <ImageField source="src" title="title" />
    </ImageInput>,
    { id: 123, pictures },
  );
  expect(screen.getAllByText("Related pictures").length).toBeGreaterThan(0);
  expect(screen.getByText("업로드할 이미지를 놓거나 클릭해서 선택하세요.")).toBeTruthy();
  for (const { title, src } of pictures)
    expect(screen.getByRole("img", { name: title }).getAttribute("src")).toBe(src);
});

it("ImageInputPreview 문서 예제: ImageInput의 그림마다 지우기 버튼을 둔다", async () => {
  const user = renderInForm(
    <ImageInput source="pictures" label="Related pictures" multiple>
      <ImageField source="src" title="title" />
    </ImageInput>,
    { id: 123, pictures },
  );
  const removes = screen.getAllByRole("button", { name: "삭제" });
  expect(removes).toHaveLength(2);
  await user.click(removes[0]!);
  await waitFor(() => expect(screen.queryByRole("img", { name: "cat.png" })).toBeNull());
  expect(screen.getByRole("img", { name: "dog.png" })).toBeTruthy();
});
