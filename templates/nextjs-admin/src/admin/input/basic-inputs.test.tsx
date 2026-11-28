// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useFormState } from "react-hook-form";
import { createI18nProvider, renderAdmin } from "../../../scripts/test/admin-render";
import {
  CheckboxGroupInput,
  DateInput,
  DateTimeInput,
  Form,
  LoadingInput,
  NullableBooleanInput,
  NumberInput,
  PasswordInput,
  RadioButtonGroupInput,
  required,
  ResourceContextProvider,
  SelectArrayInput,
  SelectInput,
  TextArrayInput,
  TimeInput,
  type I18nProvider,
} from "..";

afterEach(cleanup);

const messages: Record<string, string> = {
  "resources.posts.fields.status": "상태",
  "resources.posts.fields.category": "분류",
  "resources.posts.category.tech": "기술",
  "resources.posts.category.life": "생활",
  // 번역한 라벨이 우연히 다른 키와 같을 때 다시 번역하지 않는지 본다.
  "resources.posts.fields.kind": "custom.kind",
  "custom.kind": "두 번 번역됨",
};

/** 폼의 touched 필드 이름을 보인다. */
function Touched() {
  const { touchedFields } = useFormState();
  return <p data-testid="touched">{Object.keys(touchedFields).sort().join(",")}</p>;
}
const touched = () => screen.getByTestId("touched").textContent;

function i18n(): I18nProvider {
  const base = createI18nProvider();
  return { ...base, translate: (key, options) => messages[key] ?? base.translate(key, options) };
}

/** record로 채운 폼을 그리고, 저장 버튼을 누르면 제출한 값을 돌려준다. */
function renderForm(children: React.ReactNode, record: Record<string, unknown> = {}) {
  const onSubmit = vi.fn();
  renderAdmin(
    <ResourceContextProvider value="posts">
      <Form record={record} onSubmit={onSubmit}>
        {children}
        <button type="submit">save</button>
      </Form>
    </ResourceContextProvider>,
    { i18nProvider: i18n() },
  );
  const user = userEvent.setup();
  const submit = async () => {
    await user.click(screen.getByRole("button", { name: "save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    return onSubmit.mock.calls.at(-1)?.[0] as Record<string, unknown>;
  };
  return { user, submit };
}

const twoChoices = [
  { id: 1, name: "One" },
  { id: 2, name: "Two" },
];

it("비운 NumberInput·DateInput·DateTimeInput은 null을 낸다", async () => {
  const { user, submit } = renderForm(
    <>
      <NumberInput source="views" />
      <DateInput source="published" />
      <DateTimeInput source="starts" />
    </>,
    { views: 3, published: "2026-01-02", starts: "2026-01-02T10:30" },
  );

  for (const name of ["Views 지우기", "Published 지우기", "Starts 지우기"])
    await user.click(screen.getByRole("button", { name, hidden: true }));

  expect(await submit()).toMatchObject({ views: null, published: null, starts: null });
});

it("NullableBooleanInput은 세 상태를 null·false·true로 낸다", async () => {
  const { user, submit } = renderForm(<NullableBooleanInput source="commentable" />, {
    commentable: true,
  });
  const pick = async (index: number) => {
    await user.click(screen.getByRole("combobox", { name: /Commentable/ }));
    const options = await screen.findAllByRole("option", { hidden: true });
    await user.click(options[index]!);
    return (await submit()).commentable;
  };

  expect(await submit()).toMatchObject({ commentable: true });
  // 선택지 순서는 ra.boolean.null(한국어는 빈칸)·false·true다.
  expect(await pick(1)).toBe(false);
  expect(await pick(2)).toBe(true);
  expect(await pick(0)).toBeNull();
});

it("PasswordInput은 전환 버튼으로 값을 보이고 숨긴다", async () => {
  const { user } = renderForm(<PasswordInput source="password" />, { password: "secret" }); // betterleaks:allow
  const input = screen.getByDisplayValue("secret");

  expect(input.getAttribute("type")).toBe("password");
  await user.click(screen.getByRole("button", { name: "비밀번호 보이기" }));
  expect(input.getAttribute("type")).toBe("text");
  await user.click(screen.getByRole("button", { name: "비밀번호 숨기기" }));
  expect(input.getAttribute("type")).toBe("password");
});

it("DateTimeInput은 ISO 값을 지역 시각으로 보이고 고친 값을 지역 문자열로 낸다", async () => {
  const iso = "2026-01-02T00:00:00Z";
  const local = new Date(iso);
  const { user, submit } = renderForm(<DateTimeInput source="starts" />, { starts: iso });
  const time = screen.getByRole("textbox", { name: "Starts 시간" });
  const hours = local.getHours();
  // 테스트 기계의 시간대를 따라 지역 시각으로 보인다(ko-KR "오전 9:00" 꼴).
  expect((time as HTMLInputElement).value).toContain(`${hours % 12 || 12}:00`);

  await user.clear(time);
  await user.type(time, "14:15");
  await user.tab();

  const pad = (value: number) => String(value).padStart(2, "0");
  const day = `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())}`;
  expect((await submit()).starts).toBe(`${day}T14:15`);
});

it("CheckboxGroupInput·SelectArrayInput은 숫자 id를 원래 형으로 되돌린다", async () => {
  const { user, submit } = renderForm(
    <>
      <CheckboxGroupInput source="roles" choices={twoChoices} />
      <SelectArrayInput source="tags" choices={twoChoices} />
    </>,
    { roles: [1], tags: [] },
  );

  await user.click(screen.getByRole("checkbox", { name: "Two" }));
  await user.click(screen.getByRole("combobox", { name: /Tags/ }));
  await user.click(await screen.findByRole("option", { name: "One", hidden: true }));

  expect(await submit()).toMatchObject({ roles: [1, 2], tags: [1] });
});

it("TextArrayInput은 입력한 글자를 토큰으로 더하고 지운다", async () => {
  const { user, submit } = renderForm(<TextArrayInput source="to" />, { to: ["ann@example.com"] });
  const input = screen.getByRole("combobox", { name: /To/ });

  await user.type(input, "bob@example.com");
  await user.click(await screen.findByRole("option", { name: "bob@example.com", hidden: true }));
  expect(await submit()).toMatchObject({ to: ["ann@example.com", "bob@example.com"] });

  await user.click(screen.getByRole("button", { name: "ann@example.com 제거", hidden: true }));
  expect(await submit()).toMatchObject({ to: ["bob@example.com"] });
});

it("RadioButtonGroupInput은 선택지를 번역하고 필수 오류를 보인다", async () => {
  const { user, submit } = renderForm(
    <RadioButtonGroupInput
      source="category"
      validate={required()}
      choices={[
        { id: "tech", name: "resources.posts.category.tech" },
        { id: "life", name: "resources.posts.category.life" },
      ]}
    />,
  );

  expect(screen.getByRole("radiogroup", { name: /분류/ })).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "save" }));
  expect(await screen.findByText("필수 항목")).toBeTruthy();

  await user.click(screen.getByRole("radio", { name: "생활" }));
  expect(await submit()).toMatchObject({ category: "life" });
});

it("SelectInput은 숨은 라벨의 접근 이름도 번역한다", () => {
  renderForm(
    <SelectInput source="status" label={false} choices={[{ id: "draft", name: "Draft" }]} />,
  );
  // 전에는 원본 이름 "status"였다(D23).
  expect(screen.getByRole("combobox", { name: /상태/ })).toBeTruthy();
});

it("RadioButtonGroupInput은 react-admin처럼 숫자 id도 문자열로 낸다", async () => {
  const { user, submit } = renderForm(
    <RadioButtonGroupInput source="rank" choices={twoChoices} />,
    { rank: 1 },
  );

  // 숫자 레코드 값도 문자열 비교로 골라져 보인다.
  expect((screen.getByRole("radio", { name: "One" }) as HTMLInputElement).checked).toBe(true);
  await user.click(screen.getByRole("radio", { name: "Two" }));
  expect(await submit()).toMatchObject({ rank: "2" });
});

it("RadioButtonGroupInput·CheckboxGroupInput은 필수 표시를 보이고 native required는 달지 않는다", () => {
  renderForm(
    <>
      <RadioButtonGroupInput source="rank" validate={required()} choices={twoChoices} />
      <CheckboxGroupInput source="roles" validate={required()} choices={twoChoices} />
    </>,
  );

  expect(document.querySelector(".ra-input-rank")?.textContent).toMatch(/Rank.*필수/);
  expect(document.querySelector(".ra-input-roles")?.textContent).toMatch(/Roles.*필수/);
  expect(screen.getByRole("radiogroup", { name: /Rank/ })).toBeTruthy();
  expect(screen.getByRole("group", { name: /Roles/ })).toBeTruthy();
  expect(document.querySelectorAll("[required]")).toHaveLength(0);
});

it("Radio·Checkbox 그룹은 보이는 라벨을 aria-labelledby로 그룹 이름에 한 번만 잇는다", () => {
  renderForm(
    <>
      <RadioButtonGroupInput source="rank" validate={required()} choices={twoChoices} />
      <CheckboxGroupInput source="roles" validate={required()} choices={twoChoices} />
    </>,
  );
  for (const [role, name] of [
    ["radiogroup", "Rank"],
    ["group", "Roles"],
  ] as const) {
    const group = screen.getByRole(role, {
      name: (text) => text.match(new RegExp(name, "g"))?.length === 1,
    });
    const ids = group.getAttribute("aria-labelledby")?.split(" ") ?? [];
    const visible = ids.map((id) => document.getElementById(id)).find((el) => el?.textContent);
    // 필수 표시가 있는 보이는 라벨이 이름을 준다(필수 표시 없는 컨트롤의 숨은 라벨이 아니다).
    expect(visible?.textContent).toMatch(new RegExp(`${name}.*필수`));
  }
});

it("그룹 입력은 번역한 라벨을 Labeled에서 다시 번역하지 않는다", () => {
  renderForm(<RadioButtonGroupInput source="kind" choices={twoChoices} />);
  expect(document.querySelector(".ra-input-kind")?.textContent).toContain("custom.kind");
  expect(screen.queryByText("두 번 번역됨")).toBeNull();
});

it.each([
  [
    "RadioButtonGroupInput",
    <RadioButtonGroupInput key="rank" source="rank" choices={twoChoices} />,
    "Two",
    /Two/,
  ],
  ["DateInput", <DateInput key="published" source="published" />, "Published 지우기", /Published/],
  ["DateTimeInput", <DateTimeInput key="starts" source="starts" />, "Starts 지우기", /Starts 시간/],
  ["TimeInput", <TimeInput key="at" source="at" />, "At 지우기", /At/],
])("%s는 바꿀 때가 아니라 blur에서 touched가 된다", async (_, element, control, field) => {
  const { user } = renderForm(
    <>
      {element}
      <Touched />
    </>,
    { published: "2026-01-02", starts: "2026-01-02T10:30", at: "10:30" },
  );
  const target =
    control === "Two"
      ? screen.getByRole("radio", { name: control })
      : screen.getByRole("button", { name: control, hidden: true });
  await user.click(target);
  // react-admin은 MUI 입력의 onBlur에서만 touched로 둔다.
  expect(touched()).toBe("");
  await user.click(screen.getAllByLabelText(field, { selector: "input" })[0]!);
  await user.click(document.body);
  await waitFor(() => expect(touched()).not.toBe(""));
});

// UTC로 앞 10자를 자르는 구현은 양의 오프셋에서 00:30, 음의 오프셋에서 23:30을 다른 날로 보인다.
it.each(["Asia/Seoul", "America/Los_Angeles"])(
  "DateInput은 Date와 ISO 일시를 지역 날짜로 보인다(%s)",
  (timeZone) => {
    vi.stubEnv("TZ", timeZone);
    try {
      const early = new Date(2026, 2, 4, 0, 30);
      const late = new Date(2026, 2, 4, 23, 30);
      renderForm(
        <>
          <DateInput source="a" />
          <DateInput source="b" />
          <DateInput source="c" />
          <DateInput source="d" />
        </>,
        { a: early, b: early.toISOString(), c: late, d: late.toISOString() },
      );
      expect(screen.getAllByDisplayValue(/2026.*3.*4/)).toHaveLength(4);
    } finally {
      vi.unstubAllEnvs();
    }
  },
);

it("LoadingInput은 꺼진 입력 칸을 바로 그리고 timeout 뒤에 진행 표시만 더한다", async () => {
  renderAdmin(<LoadingInput label="Tags" timeout={10} />);
  const input = screen.getByRole("textbox", { name: "Tags" }) as HTMLInputElement;
  expect(input.getAttribute("aria-disabled")).toBe("true");
  expect(input.getAttribute("aria-busy")).toBeNull();
  await waitFor(() => expect(input.getAttribute("aria-busy")).toBe("true"));
});

it("LoadingInput 요소 라벨은 보이고 꺼진 칸의 접근 이름이 된다", () => {
  renderAdmin(<LoadingInput label={<strong>Tags</strong>} />);
  expect(screen.getByText("Tags").tagName).toBe("STRONG");
  expect(screen.getByRole("textbox", { name: "Tags" }).getAttribute("aria-disabled")).toBe("true");
});

it("PasswordInput className은 입력과 전환 버튼을 담은 바깥 요소에 붙는다", () => {
  renderForm(<PasswordInput source="password" className="custom" />);
  const root = document.querySelector(".custom");
  expect(root?.querySelector("input")).toBeTruthy();
  expect(root?.contains(screen.getByRole("button", { name: "비밀번호 보이기" }))).toBe(true);
});
