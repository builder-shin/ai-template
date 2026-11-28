// @vitest-environment jsdom
// 참조·자동완성 입력과 생성 제안(M2 Task 8).
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "@astryxdesign/core/Button";
import { Dialog } from "@astryxdesign/core/Dialog";
import { TextInput as AstryxTextInput } from "@astryxdesign/core/TextInput";
import { useCreateSuggestionContext, type RaRecord } from "ra-core";
import { useState, type ReactNode } from "react";
import { useWatch } from "react-hook-form";
import { memoryDataProvider, renderAdmin } from "../../../scripts/test/admin-render";
import {
  AutocompleteInput,
  Form,
  ReferenceArrayInput,
  ReferenceError,
  ReferenceInput,
  SelectArrayInput,
  SelectInput,
} from "..";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** 폼 값을 글자로 보인다. */
function Value({ source }: { source: string }) {
  const value: unknown = useWatch({ name: source });
  return <p>value:{JSON.stringify(value ?? null)}</p>;
}

function renderInForm(
  ui: ReactNode,
  record: Record<string, unknown>,
  db: Record<string, RaRecord[]> = {},
  spy?: (dataProvider: ReturnType<typeof memoryDataProvider>) => void,
) {
  const dataProvider = memoryDataProvider(db);
  spy?.(dataProvider);
  renderAdmin(<Form record={record}>{ui}</Form>, { dataProvider });
  return { dataProvider, user: userEvent.setup() };
}

const companies = () => ({
  companies: [
    { id: 1, name: "Acme" },
    { id: 2, name: "Beta" },
    { id: 3, name: "Bolt" },
  ],
});

it("ReferenceInput은 기본 AutocompleteInput으로 입력한 글자를 q 필터로 getList한다", async () => {
  const { dataProvider, user } = renderInForm(
    <>
      <ReferenceInput source="company_id" reference="companies" />
      <Value source="company_id" />
    </>,
    {},
    companies(),
  );
  const getList = vi.spyOn(dataProvider, "getList");
  const input = screen.getByRole("combobox", { name: /company/i });
  await user.type(input, "Be");
  const typedAt = Date.now();
  await waitFor(() =>
    expect(getList).toHaveBeenCalledWith(
      "companies",
      expect.objectContaining({ filter: { q: "Be" } }),
    ),
  );
  expect(Date.now() - typedAt).toBeGreaterThanOrEqual(200);
  await user.click(await screen.findByRole("option", { name: /Beta/, hidden: true }));
  expect(await screen.findByText("value:2")).toBeTruthy();
});

it("ReferenceInput은 현재 값의 레코드를 getMany로 보인다", async () => {
  let getMany: unknown;
  renderInForm(
    <ReferenceInput source="company_id" reference="companies" />,
    { company_id: 3 },
    companies(),
    (dataProvider) => (getMany = vi.spyOn(dataProvider, "getMany")),
  );
  expect((await screen.findAllByText("Bolt")).length).toBeGreaterThan(0);
  expect(getMany).toHaveBeenCalledWith("companies", expect.objectContaining({ ids: [3] }));
});

it("ReferenceArrayInput은 고른 id 배열을 저장하고 토큰으로 보인다", async () => {
  const { user } = renderInForm(
    <>
      <ReferenceArrayInput source="tag_ids" reference="tags" />
      <Value source="tag_ids" />
    </>,
    { tag_ids: [1] },
    {
      tags: [
        { id: 1, name: "react" },
        { id: 2, name: "vue" },
      ],
    },
  );
  expect(await screen.findByText("react")).toBeTruthy();
  await user.type(screen.getByRole("combobox", { name: /tag/i }), "vu");
  await user.click(await screen.findByRole("option", { name: /vue/, hidden: true }));
  expect(await screen.findByText("value:[1,2]")).toBeTruthy();
  expect(screen.getByText("vue")).toBeTruthy();
});

it("AutocompleteInput onCreate는 새 선택지를 만들고 값으로 고른다", async () => {
  const choices = [{ id: "tech", name: "Tech" }];
  const onCreate = vi.fn((filter?: string) => {
    const choice = { id: String(filter).toLowerCase(), name: String(filter) };
    choices.push(choice);
    return choice;
  });
  const { user } = renderInForm(
    <>
      <AutocompleteInput source="category" choices={choices} onCreate={onCreate} />
      <Value source="category" />
    </>,
    {},
  );
  await user.type(screen.getByRole("combobox", { name: /category/i }), "Music");
  await user.click(await screen.findByRole("option", { name: /Music 만들기/, hidden: true }));
  expect(onCreate).toHaveBeenCalledWith("Music");
  expect(await screen.findByText('value:"music"')).toBeTruthy();
});

const categories = [{ id: "tech", name: "Tech" }];

function CreateCategory() {
  const { filter, onCancel, onCreate } = useCreateSuggestionContext();
  const [value, setValue] = useState(filter ?? "");
  return (
    <Dialog isOpen onOpenChange={(isOpen) => isOpen || onCancel()}>
      <AstryxTextInput label="New category" value={value} onChange={setValue} />
      <Button
        label="Save category"
        onClick={() => {
          const category = { id: value.toLowerCase(), name: value };
          categories.push(category);
          onCreate(category);
        }}
      />
    </Dialog>
  );
}

it("SelectInput create 요소는 대화상자에서 만든 레코드를 고른다", async () => {
  const { user } = renderInForm(
    <>
      <SelectInput source="category" choices={categories} create={<CreateCategory />} />
      <Value source="category" />
    </>,
    {},
  );
  await user.click(screen.getByRole("combobox", { name: /category/i }));
  await user.click(await screen.findByRole("option", { name: "만들기", hidden: true }));
  await user.type(screen.getByRole("textbox", { name: "New category", hidden: true }), "Music");
  await user.click(screen.getByRole("button", { name: "Save category", hidden: true }));
  expect(await screen.findByText('value:"music"')).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Save category", hidden: true })).toBeNull();
});

it("SelectArrayInput onCreate는 만든 선택지를 값 끝에 더한다", async () => {
  const choices = [{ id: "admin", name: "Admin" }];
  const onCreate = vi.fn(() => {
    const choice = { id: "editor", name: "Editor" };
    choices.push(choice);
    return choice;
  });
  const { user } = renderInForm(
    <>
      <SelectArrayInput source="roles" choices={choices} onCreate={onCreate} />
      <Value source="roles" />
    </>,
    { roles: ["admin"] },
  );
  await user.click(screen.getByRole("combobox", { name: /roles/i }));
  await user.click(await screen.findByRole("option", { name: "만들기", hidden: true }));
  expect(await screen.findByText('value:["admin","editor"]')).toBeTruthy();
});

it("참조 목록 읽기가 실패하면 ReferenceError를 보인다", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  renderInForm(
    <ReferenceInput source="company_id" reference="companies" queryOptions={{ retry: false }} />,
    {},
    companies(),
    (dataProvider) =>
      vi.spyOn(dataProvider, "getList").mockRejectedValue(new Error("목록을 읽지 못했다")),
  );
  expect(await screen.findByText("목록을 읽지 못했다", {}, { timeout: 3000 })).toBeTruthy();

  cleanup();
  renderAdmin(<ReferenceError label="Company" error={new Error("참조 오류")} />);
  // Astryx TextInput은 native disabled 대신 aria-disabled를 단다.
  expect(screen.getByRole("textbox", { name: "Company" }).getAttribute("aria-disabled")).toBe(
    "true",
  );
  expect(screen.getByText("참조 오류")).toBeTruthy();
});
