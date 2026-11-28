// @vitest-environment jsdom
// 탭 폼·탭 상세 부품의 react-admin 5.15.7 문서 예제다(D4).
// FormTab·Tab은 문서 페이지가 없어 TabbedForm.md·TabbedShowLayout.md의 `<….Tab>` 절 첫 예제를 쓴다.
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import {
  createI18nProvider,
  memoryDataProvider,
  renderAdminApp,
} from "../../../scripts/test/admin-render";
import {
  BooleanField,
  BooleanInput,
  DataTable,
  DateField,
  DateInput,
  Edit,
  EditButton,
  minValue,
  number,
  NumberField,
  NumberInput,
  ReferenceManyField,
  required,
  Resource,
  RichTextField,
  RichTextInput,
  Show,
  TabbedForm,
  TabbedShowLayout,
  TextField,
  TextInput,
  type I18nProvider,
} from "..";

afterEach(cleanup);

const db = () => ({
  posts: [
    {
      id: 1,
      title: "Hello",
      teaser: "First teaser",
      body: "<p>First <b>body</b></p>",
      password: "",
      published_at: "2026-01-02",
      average_note: 4,
      commentable: true,
      views: 12,
    },
  ],
  comments: [{ id: 1, body: "Nice post", post_id: 1, created_at: "2026-01-03" }],
});

function renderPost(pages: { edit?: () => ReactNode; show?: () => ReactNode }, path: string) {
  const dataProvider = memoryDataProvider(db());
  const update = vi.spyOn(dataProvider, "update");
  renderAdminApp(
    <>
      <Resource
        name="posts"
        list={() => <p>posts list</p>}
        {...(pages.edit ? { edit: pages.edit } : {})}
        {...(pages.show ? { show: pages.show } : {})}
      />
      <Resource name="comments" edit={() => <p>comment edit</p>} />
    </>,
    { dataProvider, path },
  );
  return { update, user: userEvent.setup() };
}

it("TabbedForm 문서 예제: 네 탭으로 나눈 입력을 보이고 탭을 바꿔도 값을 지킨다", async () => {
  const PostEdit = () => (
    <Edit>
      <TabbedForm>
        <TabbedForm.Tab label="summary">
          <TextInput disabled label="Id" source="id" />
          <TextInput source="title" validate={required()} />
          <TextInput multiline source="teaser" validate={required()} />
        </TabbedForm.Tab>
        <TabbedForm.Tab label="body">
          <RichTextInput source="body" validate={required()} label={false} />
        </TabbedForm.Tab>
        <TabbedForm.Tab label="Miscellaneous">
          <TextInput label="Password (if protected post)" source="password" type="password" />
          <DateInput label="Publication date" source="published_at" />
          <NumberInput source="average_note" validate={[number(), minValue(0)]} />
          <BooleanInput label="Allow comments?" source="commentable" defaultValue />
          <TextInput disabled label="Nb views" source="views" />
        </TabbedForm.Tab>
        <TabbedForm.Tab label="comments">
          <ReferenceManyField reference="comments" target="post_id" label={false}>
            <DataTable>
              <DataTable.Col source="body" />
              <DataTable.Col source="created_at" field={DateField} />
              <DataTable.Col>
                <EditButton />
              </DataTable.Col>
            </DataTable>
          </ReferenceManyField>
        </TabbedForm.Tab>
      </TabbedForm>
    </Edit>
  );
  const { user } = renderPost({ edit: PostEdit }, "/posts/1");

  const title = await screen.findByDisplayValue("Hello");
  expect(
    screen.getAllByRole("link").filter((link) => link.className.includes("form-tab")),
  ).toHaveLength(4);
  // 링크 탭이라 패널은 탭 링크가 이름을 주는 region이다.
  const panels = screen.getAllByRole("region", { hidden: true });
  expect(panels.map((panel) => panel.hidden)).toEqual([false, true, true, true]);

  await user.type(title, "!");
  await user.click(screen.getByRole("link", { name: "Miscellaneous" }));
  await waitFor(() => expect(panels[2]!.hidden).toBe(false));
  expect(within(panels[2]!).getByDisplayValue("12")).toBeTruthy();
  expect(within(panels[0]!).getByDisplayValue("Hello!")).toBeTruthy();

  await user.click(screen.getByRole("link", { name: "comments" }));
  expect(await within(panels[3]!).findByText("Nice post")).toBeTruthy();
});

it("FormTab 문서 예제: label을 번역 키로 받아 탭 이름을 번역한다", async () => {
  // 원본의 sx={{ maxWidth: '40em' }}는 MUI 전용이라 뺐다.
  const base = createI18nProvider();
  const i18nProvider: I18nProvider = {
    ...base,
    translate: (key, options) =>
      key === "resources.products.tabs.image" ? "이미지" : base.translate(key, options),
  };
  const ProductEdit = () => (
    <Edit>
      <TabbedForm>
        <TabbedForm.Tab label="resources.products.tabs.image">
          <TextInput source="title" />
        </TabbedForm.Tab>
      </TabbedForm>
    </Edit>
  );
  renderAdminApp(<Resource name="posts" edit={ProductEdit} />, {
    dataProvider: memoryDataProvider(db()),
    i18nProvider,
    path: "/posts/1",
  });

  expect(await screen.findByDisplayValue("Hello")).toBeTruthy();
  expect(screen.getByRole("link", { name: "이미지" }).getAttribute("href")).toBe("/posts/1");
});

it("TabbedShowLayout 문서 예제: 고른 탭의 필드만 라벨과 함께 보인다", async () => {
  const PostShow = () => (
    <Show>
      <TabbedShowLayout>
        <TabbedShowLayout.Tab label="summary">
          <TextField label="Id" source="id" />
          <TextField source="title" />
          <TextField source="teaser" />
        </TabbedShowLayout.Tab>
        <TabbedShowLayout.Tab label="body" path="body">
          <RichTextField source="body" label={false} />
        </TabbedShowLayout.Tab>
        <TabbedShowLayout.Tab label="Miscellaneous" path="miscellaneous">
          {/* 원본의 TextField type·BooleanField defaultValue는 MUI Typography로 흘려보내는 props라 뺐다. */}
          <TextField label="Password (if protected post)" source="password" />
          <DateField label="Publication date" source="published_at" />
          <NumberField source="average_note" />
          <BooleanField label="Allow comments?" source="commentable" />
          <TextField label="Nb views" source="views" />
        </TabbedShowLayout.Tab>
        <TabbedShowLayout.Tab label="comments" path="comments">
          <ReferenceManyField reference="comments" target="post_id" label={false}>
            <DataTable>
              <DataTable.Col source="body" />
              <DataTable.Col source="created_at" field={DateField} />
              <DataTable.Col>
                <EditButton />
              </DataTable.Col>
            </DataTable>
          </ReferenceManyField>
        </TabbedShowLayout.Tab>
      </TabbedShowLayout>
    </Show>
  );
  const { user } = renderPost({ show: PostShow }, "/posts/1/show");

  expect(await screen.findByText("First teaser")).toBeTruthy();
  expect(screen.getByText("Id")).toBeTruthy();
  expect(screen.queryByText("Nb views")).toBeNull();

  await user.click(screen.getByRole("link", { name: "Miscellaneous" }));
  expect(await screen.findByText("Nb views")).toBeTruthy();
  expect(screen.getByText("Publication date")).toBeTruthy();
  expect(screen.queryByText("First teaser")).toBeNull();

  await user.click(screen.getByRole("link", { name: "comments" }));
  expect(await screen.findByText("Nice post")).toBeTruthy();
});

it("Tab 문서 예제: 필드의 label이 Labeled 라벨이 된다", async () => {
  const PostShow = () => (
    <Show>
      <TabbedShowLayout>
        <TabbedShowLayout.Tab label="main">
          <TextField label="My Custom Title" source="title" />
        </TabbedShowLayout.Tab>
      </TabbedShowLayout>
    </Show>
  );
  renderPost({ show: PostShow }, "/posts/1/show");

  expect(await screen.findByText("Hello")).toBeTruthy();
  expect(screen.getByText("My Custom Title")).toBeTruthy();
  expect(screen.getByRole("link", { name: "main" }).getAttribute("href")).toBe("/posts/1/show");
});
