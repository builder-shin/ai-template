// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderAdmin } from "../../../scripts/test/admin-render";
import {
  Edit,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  SimpleForm,
  testDataProvider,
  TextInput,
  type DataProvider,
} from "..";

afterEach(cleanup);

it("edit view renders its form inside a bordered container with save toolbar below", async () => {
  renderAdmin(
    <ResourceDefinitionContextProvider
      definitions={{ posts: { name: "posts", hasList: true, hasEdit: true } }}
    >
      <ResourceContextProvider value="posts">
        <Edit id={1}>
          <SimpleForm>
            <TextInput source="title" />
          </SimpleForm>
        </Edit>
      </ResourceContextProvider>
    </ResourceDefinitionContextProvider>,
    {
      dataProvider: testDataProvider({
        getOne: async () => ({ data: { id: 1, title: "첫 글" } }),
      } as Partial<DataProvider> as never),
      initialEntries: ["/posts/1"],
    },
  );
  const input = await screen.findByRole("textbox");
  const toolbar = screen.getByRole("toolbar");
  const frame = input.closest(".edit-page");
  expect(frame).toBeTruthy();
  // 툴바는 입력과 같은 상자 안, 입력 뒤에 있다.
  expect(toolbar.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  const box = input.closest("form")!.parentElement!;
  expect(box.contains(toolbar)).toBe(true);
  // 폼 입력 줄은 읽기 좋은 폭으로 제한한다.
  const fields = input.closest("form")!.firstElementChild as HTMLElement;
  expect(fields.getAttribute("data-form-fields")).toBe("");
});
