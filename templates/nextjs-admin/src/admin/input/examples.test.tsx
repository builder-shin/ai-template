// @vitest-environment jsdom
// 입력 부품의 react-admin 5.15.7 문서 첫 Usage 예제다(D4).
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import {
  memoryDataProvider,
  renderAdmin,
  renderAdminApp,
} from "../../../scripts/test/admin-render";
import {
  BooleanInput,
  CheckboxGroupInput,
  Create,
  DateInput,
  DateTimeInput,
  Edit,
  Form,
  NullableBooleanInput,
  NumberInput,
  PasswordInput,
  RadioButtonGroupInput,
  required,
  Resource,
  SelectArrayInput,
  SimpleForm,
  TextArrayInput,
  TextInput,
  TimeInput,
} from "..";

afterEach(() => {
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
  await user.click(screen.getByRole("button", { name: "저장" }));
  expect(await screen.findByText("posts list")).toBeTruthy();

  // Edit 기본 undoable이라 알림이 닫히는 4000ms 뒤에 update를 부른다.
  await waitFor(
    () =>
      expect(update).toHaveBeenCalledWith(
        "posts",
        expect.objectContaining({ data: expect.objectContaining({ average_note: 4.5 }) }),
      ),
    { timeout: 6000 },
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
  const password = screen.getByLabelText(/Password/, { selector: "input" });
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
