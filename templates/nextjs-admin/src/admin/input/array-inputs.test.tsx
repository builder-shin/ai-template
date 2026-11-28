// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { renderAdmin } from "../../../scripts/test/admin-render";
import {
  ArrayInput,
  Form,
  required,
  ResourceContextProvider,
  SimpleFormIterator,
  SimpleFormIteratorItem,
  TextInput,
  TranslatableInputs,
  type RaRecord,
} from "..";

afterEach(cleanup);

/** record로 채운 폼을 그리고, 저장 버튼을 누르면 제출한 값을 돌려준다. */
function renderForm(children: ReactNode, record: Record<string, unknown> = {}) {
  const onSubmit = vi.fn();
  renderAdmin(
    <ResourceContextProvider value="posts">
      <Form record={record} onSubmit={onSubmit}>
        {children}
        <button type="submit">save</button>
      </Form>
    </ResourceContextProvider>,
  );
  const user = userEvent.setup();
  const submit = async () => {
    onSubmit.mockClear();
    await user.click(screen.getByRole("button", { name: "save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    return onSubmit.mock.calls.at(-1)?.[0] as Record<string, unknown>;
  };
  return { user, submit, onSubmit };
}

const items = (props: Partial<Parameters<typeof SimpleFormIterator>[0]> = {}): ReactNode => (
  <ArrayInput source="items">
    <SimpleFormIterator {...props}>
      <TextInput source="name" />
    </SimpleFormIterator>
  </ArrayInput>
);

const values = () =>
  screen.getAllByRole("textbox").map((input) => (input as HTMLInputElement).value);

it("SimpleFormIterator는 항목을 더하고 지우고 순서를 바꿔 배열로 저장한다", async () => {
  const { user, submit } = renderForm(items(), { items: [{ name: "a" }, { name: "b" }] });
  expect(screen.getByText("Items")).toBeTruthy();
  expect(values()).toEqual(["a", "b"]);

  await user.click(screen.getByRole("button", { name: "추가" }));
  await user.type(screen.getAllByRole("textbox")[2]!, "c");
  expect(values()).toEqual(["a", "b", "c"]);

  // 첫 항목의 위로·마지막 항목의 아래로는 꺼져 있다.
  const ups = screen.getAllByRole("button", { name: "위로 이동" });
  const downs = screen.getAllByRole("button", { name: "아래로 이동" });
  expect(ups.map((button) => button.getAttribute("aria-disabled"))).toEqual(["true", null, null]);
  expect(downs.map((button) => button.getAttribute("aria-disabled"))).toEqual([null, null, "true"]);
  await user.click(ups[2]!);
  expect(values()).toEqual(["a", "c", "b"]);

  await user.click(screen.getAllByRole("button", { name: "제거" })[0]!);
  expect(values()).toEqual(["c", "b"]);

  expect(await submit()).toMatchObject({ items: [{ name: "c" }, { name: "b" }] });
});

it("ArrayInput은 배열 검증 오류를 제출한 뒤에 보인다", async () => {
  const { user, onSubmit } = renderForm(
    <ArrayInput source="items" validate={required()} helperText="한 개 이상">
      <SimpleFormIterator>
        <TextInput source="name" />
      </SimpleFormIterator>
    </ArrayInput>,
    { items: [] },
  );
  expect(screen.getByText("한 개 이상")).toBeTruthy();
  expect(screen.queryByText("필수 항목")).toBeNull();

  await user.click(screen.getByRole("button", { name: "save" }));
  await waitFor(() => expect(screen.getAllByText("필수 항목").length).toBeGreaterThan(0));
  expect(onSubmit).not.toHaveBeenCalled();
});

function Trigger() {
  const { trigger } = useFormContext();
  return (
    <button type="button" onClick={() => void trigger("items")}>
      check
    </button>
  );
}

const requiredItems = (
  <ArrayInput source="items" validate={required()}>
    <SimpleFormIterator>
      <TextInput source="name" />
    </SimpleFormIterator>
  </ArrayInput>
);

it("ArrayInput은 마운트 뒤 trigger()로 생긴 오류를 건드리지 않아도 보인다", async () => {
  const { user } = renderForm(
    <>
      {requiredItems}
      <Trigger />
    </>,
    { items: [] },
  );
  expect(screen.queryByText("필수 항목")).toBeNull();
  await user.click(screen.getByRole("button", { name: "check" }));
  expect(await screen.findByText("필수 항목")).toBeTruthy();
});

it("SimpleFormIterator는 react-admin의 RaSimpleFormIterator-* class를 달고 항목은 memo다", () => {
  renderForm(items({ inline: true, fullWidth: true, getItemLabel: (index) => `#${index + 1}` }), {
    items: [{ name: "a" }],
  });
  for (const name of [
    "list",
    "line",
    "index",
    "form",
    "inline",
    "action",
    "buttons",
    "add",
    "clear",
  ])
    expect(document.querySelector(`.RaSimpleFormIterator-${name}`), name).toBeTruthy();
  expect(document.querySelector(".fullwidth .RaSimpleFormIterator-list")).toBeTruthy();
  // react-admin과 같이 React.memo로 감싼다(긴 배열에서 바뀌지 않은 항목을 다시 그리지 않는다).
  expect((SimpleFormIteratorItem as unknown as { $$typeof: symbol }).$$typeof).toBe(
    Symbol.for("react.memo"),
  );
});

it("disableRemove 함수가 참인 항목은 지우기 버튼이 없다", async () => {
  const { user, submit } = renderForm(
    items({ disableRemove: (record: RaRecord) => record.locked === true }),
    { items: [{ name: "a", locked: true }, { name: "b" }] },
  );

  const rows = screen.getAllByRole("listitem");
  expect(within(rows[0]!).queryByRole("button", { name: "제거" })).toBeNull();
  await user.click(within(rows[1]!).getByRole("button", { name: "제거" }));
  expect(values()).toEqual(["a"]);
  // 함수는 항목마다 판단하므로 전체 지우기는 남는다(react-admin은 disableRemove === true일 때만 숨긴다).
  expect(screen.getByRole("button", { name: "목록 비우기" })).toBeTruthy();

  expect(await submit()).toMatchObject({ items: [{ name: "a", locked: true }] });
});

it("전체 지우기는 확인한 뒤에만 비운다", async () => {
  const { user, submit } = renderForm(items(), { items: [{ name: "a" }, { name: "b" }] });

  await user.click(screen.getByRole("button", { name: "목록 비우기" }));
  const dialog = await screen.findByRole("alertdialog", { hidden: true });
  expect(within(dialog).getByText("목록 전체를 비우시겠습니까?")).toBeTruthy();
  await user.click(within(dialog).getByRole("button", { name: "취소", hidden: true }));
  await waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull());
  expect(values()).toEqual(["a", "b"]);

  await user.click(screen.getByRole("button", { name: "목록 비우기" }));
  await user.click(await screen.findByRole("button", { name: "확인", hidden: true }));
  // Astryx AlertDialog는 실행 버튼 뒤에 스스로 닫지 않으므로 확인 처리에서 닫는다.
  await waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull());
  expect(screen.queryAllByRole("textbox")).toEqual([]);
  // 비면 전체 지우기 버튼도 사라진다.
  expect(screen.queryByRole("button", { name: "목록 비우기" })).toBeNull();

  expect(await submit()).toMatchObject({ items: [] });
});

it("TranslatableInputs는 로케일별 값을 groupKey 경로로 저장하고 오류 탭에 표시를 단다", async () => {
  const { user, submit, onSubmit } = renderForm(
    <TranslatableInputs locales={["en", "fr"]} defaultLocale="en" groupKey="essential">
      <TextInput source="name" validate={required()} />
    </TranslatableInputs>,
    { name: { en: "White trousers" } },
  );

  const en = screen.getByRole("tab", { name: "En" });
  const fr = screen.getByRole("tab", { name: "Fr" });
  expect(en.id).toBe("translatable-header-essentialen");
  expect(en.getAttribute("aria-selected")).toBe("true");
  // 고르지 않은 로케일의 입력도 그려 두고 숨긴다(react-admin과 같이 검증·오류 표시가 이어진다).
  const panels = screen.getAllByRole("tabpanel", { hidden: true });
  expect(panels.map((panel) => [panel.id, panel.hidden])).toEqual([
    ["translatable-content-essentialen", false],
    ["translatable-content-essentialfr", true],
  ]);

  await user.click(screen.getByRole("button", { name: "save" }));
  await waitFor(() => expect(within(fr).getByRole("img", { hidden: true })).toBeTruthy());
  expect(within(en).queryByRole("img", { hidden: true })).toBeNull();
  expect(onSubmit).not.toHaveBeenCalled();

  await user.click(fr);
  expect(panels[1]!.hidden).toBe(false);
  await user.type(within(panels[1]!).getByRole("textbox"), "Pantalon blanc");
  await waitFor(() => expect(within(fr).queryByRole("img", { hidden: true })).toBeNull());

  expect(await submit()).toMatchObject({
    name: { en: "White trousers", fr: "Pantalon blanc" },
  });
});

it("TranslatableInputs 탭의 기본 이름은 inflection capitalize와 같다", () => {
  renderForm(
    <TranslatableInputs locales={["en", "pt-BR"]} defaultLocale="en">
      <TextInput source="name" />
    </TranslatableInputs>,
  );
  expect(screen.getByRole("tab", { name: "Pt-br" })).toBeTruthy();
});
