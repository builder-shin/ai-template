// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import type { ReactNode } from "react";
import { cleanup, screen } from "@testing-library/react";
import { renderAdmin } from "../../../scripts/test/admin-render";
import {
  Edit,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  FormTab,
  SimpleForm,
  TabbedForm,
  testDataProvider,
  TextInput,
  type DataProvider,
} from "..";

afterEach(cleanup);

function renderEdit(form: ReactNode) {
  renderAdmin(
    <ResourceDefinitionContextProvider
      definitions={{ posts: { name: "posts", hasList: true, hasEdit: true } }}
    >
      <ResourceContextProvider value="posts">
        <Edit id={1}>{form}</Edit>
      </ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    {
      dataProvider: testDataProvider({
        getOne: async () => ({ data: { id: 1, title: "첫 글" } }),
      } as Partial<DataProvider> as never),
      initialEntries: ["/posts/1"],
    },
  );
}

// 입력과 툴바를 함께 담은, 폭이 제한된 가장 가까운 상자.
const widthBox = (el: HTMLElement) => {
  let node: HTMLElement | null = el;
  while (node && node.style.maxWidth !== "640px") node = node.parentElement;
  return node;
};

async function expectFramed() {
  const input = await screen.findByRole("textbox");
  const toolbar = screen.getByRole("toolbar");
  const box = widthBox(input);
  expect(box).toBeTruthy();
  expect(box!.contains(toolbar)).toBe(true);
  // 툴바는 입력 뒤에 있다.
  expect(input.compareDocumentPosition(toolbar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  // 상자는 페이지 틀 안의 Card(폼의 부모) 안에 있고, 폼 부모가 페이지 틀 바로 그 자리는 아니다.
  const page = box!.closest(".edit-page")!;
  const card = box!.closest("form")!.parentElement!;
  expect(page.contains(card)).toBe(true);
  expect(card).not.toBe(page);
}

it("edit view renders its form inside a bordered container with save toolbar below", async () => {
  renderEdit(
    <SimpleForm>
      <TextInput source="title" />
    </SimpleForm>,
  );
  await expectFramed();
});

it("tabbed form limits its width and keeps the toolbar in the same box", async () => {
  renderEdit(
    <TabbedForm syncWithLocation={false}>
      <FormTab label="기본">
        <TextInput source="title" />
      </FormTab>
    </TabbedForm>,
  );
  await expectFramed();
});
