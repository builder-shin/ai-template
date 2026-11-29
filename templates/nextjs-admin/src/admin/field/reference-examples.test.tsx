// @vitest-environment jsdom
// 참조·반복 필드의 react-admin 5.15.7 문서 첫 Usage 예제다(D4). examples.test.tsx가 600줄을 넘지 않게 나눴다.
import { afterEach, expect, it } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { memoryDataProvider, renderAdminApp } from "../../../scripts/test/admin-render";
import {
  ArrayField,
  ChipField,
  Count,
  DataTable,
  DateField,
  EditButton,
  List,
  NumberField,
  ReferenceArrayField,
  ReferenceField,
  ReferenceManyCount,
  ReferenceManyField,
  ReferenceOneField,
  Resource,
  Show,
  SimpleShowLayout,
  SingleFieldList,
  TextField,
  TranslatableFields,
  type RaRecord,
} from "..";

afterEach(cleanup);

const app = (resources: React.ReactNode, db: Record<string, RaRecord[]>, path: string) =>
  renderAdminApp(resources, { dataProvider: memoryDataProvider(db), path });

it("ArrayField 문서 예제: 태그 칩과 backlinks 표를 보인다", async () => {
  // ChipField의 size="small"(MUI Chip prop)은 뺐다.
  const PostShow = () => (
    <Show>
      <SimpleShowLayout>
        <TextField source="title" />
        <ArrayField source="tags">
          <SingleFieldList linkType={false}>
            <ChipField source="name" />
          </SingleFieldList>
        </ArrayField>
        <ArrayField source="backlinks">
          <DataTable bulkActionButtons={false}>
            <DataTable.Col source="uuid" />
            <DataTable.Col source="date" />
            <DataTable.Col source="url" />
          </DataTable>
        </ArrayField>
      </SimpleShowLayout>
    </Show>
  );
  const post = {
    id: 123,
    title: "Lorem Ipsum Sit Amet",
    tags: [{ name: "dolor" }, { name: "sit" }, { name: "amet" }],
    backlinks: [
      {
        uuid: "34fdf393-f449-4b04-a423-38ad02ae159e",
        date: "2012-08-10T00:00:00.000Z",
        url: "https://example.com/foo/bar.html",
      },
      {
        uuid: "d907743a-253d-4ec1-8329-404d4c5e6cf1",
        date: "2012-08-14T00:00:00.000Z",
        url: "https://blog.johndoe.com/2012/08/12/foobar.html",
      },
    ],
  };
  app(<Resource name="posts" show={PostShow} />, { posts: [post] }, "/posts/123/show");

  expect(await screen.findByText("dolor")).toBeTruthy();
  expect(screen.getByText("amet")).toBeTruthy();
  expect(screen.getByText("https://example.com/foo/bar.html")).toBeTruthy();
  expect(screen.getAllByRole("row")).toHaveLength(3);
});

it("Count 문서 예제: 현재 resource의 레코드 수를 보인다", async () => {
  const PostCount = () => <Count />;
  app(
    <Resource name="posts" list={PostCount} />,
    { posts: [{ id: 1 }, { id: 2 }, { id: 3 }] },
    "/posts",
  );
  expect(await screen.findByText("3")).toBeTruthy();
});

const tagDb = () => ({
  posts: [
    { id: 1, title: "Hello", tag_ids: [1, 2], tags: [1], views: 10, published_at: "2026-01-02" },
    { id: 2, title: "World", tag_ids: [2], tags: [2], views: 20, published_at: "2026-02-03" },
  ],
  tags: [
    { id: 1, name: "tech" },
    { id: 2, name: "news" },
  ],
  comments: [
    { id: 1, post_id: 1 },
    { id: 2, post_id: 1 },
    { id: 3, post_id: 2 },
  ],
});

it("ReferenceArrayField 문서 예제: 목록의 태그를 recordRepresentation 칩으로 보인다", async () => {
  const PostList = () => (
    <List>
      <DataTable>
        <DataTable.Col source="id" />
        <DataTable.Col source="title" />
        <DataTable.Col source="tag_ids" label="Tags">
          <ReferenceArrayField reference="tags" source="tag_ids" />
        </DataTable.Col>
        <DataTable.Col>
          <EditButton />
        </DataTable.Col>
      </DataTable>
    </List>
  );
  app(
    <>
      <Resource name="posts" list={PostList} />
      <Resource name="tags" recordRepresentation="name" />
    </>,
    tagDb(),
    "/posts",
  );

  const tech = await screen.findByText("tech");
  const helloRow = tech.closest("tr")!;
  expect(within(helloRow).getByText("Hello")).toBeTruthy();
  expect(within(helloRow).getByText("news").closest("a")?.getAttribute("href")).toBe("/tags/2");
  expect(screen.getAllByText("news")).toHaveLength(2);
  expect(screen.getAllByText("tech")).toHaveLength(1);
});

it("ReferenceManyCount 문서 예제: 글마다 댓글 수 링크를 보인다", async () => {
  const PostList = () => (
    <List>
      <DataTable>
        <DataTable.Col source="id" />
        <DataTable.Col source="title" />
        <DataTable.Col source="published_at" sortByOrder="DESC" field={DateField} />
        <DataTable.Col label="Nb comments">
          <ReferenceManyCount reference="comments" target="post_id" link />
        </DataTable.Col>
        <DataTable.Col source="views" sortByOrder="DESC" field={NumberField} />
        <DataTable.Col source="tags" label="Tags">
          <ReferenceArrayField reference="tags" source="tags">
            <SingleFieldList>
              <ChipField source="name.en" />
            </SingleFieldList>
          </ReferenceArrayField>
        </DataTable.Col>
      </DataTable>
    </List>
  );
  const db = tagDb();
  db.tags = [
    { id: 1, name: { en: "tech" } },
    { id: 2, name: { en: "news" } },
  ] as never;
  app(
    <>
      <Resource name="posts" list={PostList} />
      <Resource name="tags" />
      <Resource name="comments" />
    </>,
    db,
    "/posts",
  );

  const link = await screen.findByRole("link", { name: "2" });
  expect(link.getAttribute("href")).toBe(
    `/comments?filter=${encodeURIComponent(JSON.stringify({ post_id: 1 }))}`,
  );
  expect(await screen.findByRole("link", { name: "1" })).toBeTruthy();
  expect(await screen.findByText("tech")).toBeTruthy();
});

it("ReferenceManyField 문서 예제: 저자의 책을 표로 보인다", async () => {
  const AuthorShow = () => (
    <Show>
      <SimpleShowLayout>
        <TextField source="first_name" />
        <TextField source="last_name" />
        <ReferenceManyField reference="books" target="author_id" label="Books">
          <DataTable>
            <DataTable.Col source="title" />
            <DataTable.Col source="published_at" field={DateField} />
          </DataTable>
        </ReferenceManyField>
      </SimpleShowLayout>
    </Show>
  );
  app(
    <Resource name="authors" show={AuthorShow} />,
    {
      authors: [{ id: 1, first_name: "Leo", last_name: "Tolstoy" }],
      books: [
        { id: 1, author_id: 1, title: "War and Peace", published_at: "1869-01-01" },
        { id: 2, author_id: 2, title: "Other book", published_at: "1900-01-01" },
      ],
    },
    "/authors/1/show",
  );

  expect(await screen.findByText("War and Peace")).toBeTruthy();
  expect(screen.queryByText("Other book")).toBeNull();
  expect(screen.getByText("Books")).toBeTruthy();
});

it("ReferenceOneField 문서 예제: 책 상세의 장르와 ISBN을 보인다", async () => {
  const BookShow = () => (
    <Show>
      <SimpleShowLayout>
        <TextField source="title" />
        <DateField source="published_at" />
        <ReferenceField source="authorId" reference="authors" />
        <ReferenceOneField label="Genre" reference="book_details" target="book_id">
          <TextField source="genre" />
        </ReferenceOneField>
        <ReferenceOneField label="ISBN" reference="book_details" target="book_id">
          <TextField source="ISBN" />
        </ReferenceOneField>
      </SimpleShowLayout>
    </Show>
  );
  app(
    <>
      <Resource name="books" show={BookShow} />
      <Resource name="authors" recordRepresentation="name" />
    </>,
    {
      books: [{ id: 1, title: "Dune", published_at: "1965-08-01", authorId: 1 }],
      authors: [{ id: 1, name: "Frank Herbert" }],
      book_details: [{ id: 5, book_id: 1, genre: "Science fiction", ISBN: "9780441013593" }],
    },
    "/books/1/show",
  );

  expect(await screen.findByText("Science fiction")).toBeTruthy();
  expect(await screen.findByText("9780441013593")).toBeTruthy();
  expect(screen.getByText("Genre")).toBeTruthy();
  expect(await screen.findByText("Frank Herbert")).toBeTruthy();
});

it("SingleFieldList 문서 예제: 글의 태그를 칩 링크로 보인다", async () => {
  const PostShow = () => (
    <Show>
      <SimpleShowLayout>
        <TextField source="title" />
        <ReferenceArrayField label="Tags" reference="tags" source="tags">
          <SingleFieldList />
        </ReferenceArrayField>
      </SimpleShowLayout>
    </Show>
  );
  app(
    <>
      <Resource name="posts" show={PostShow} />
      <Resource name="tags" recordRepresentation="name" />
    </>,
    tagDb(),
    "/posts/1/show",
  );

  expect((await screen.findByText("tech")).closest("a")?.getAttribute("href")).toBe("/tags/1");
  expect(screen.getByText("Tags")).toBeTruthy();
});

it("TranslatableFields 문서 예제: 로케일 탭을 고르면 그 언어의 값을 보인다", async () => {
  const OrganizationShow = () => (
    <Show>
      <SimpleShowLayout>
        <TranslatableFields locales={["en", "fr"]}>
          <TextField source="title" />
          <TextField source="description" />
        </TranslatableFields>
      </SimpleShowLayout>
    </Show>
  );
  app(
    <Resource name="organizations" show={OrganizationShow} />,
    {
      organizations: [
        {
          id: 1,
          title: { en: "Acme", fr: "Acmé" },
          description: { en: "A company", fr: "Une entreprise" },
        },
      ],
    },
    "/organizations/1/show",
  );

  await userEvent.click(await screen.findByRole("tab", { name: "Fr" }));
  expect(await screen.findByText("Une entreprise")).toBeTruthy();
  expect(screen.getByText("Acmé")).toBeTruthy();
  await userEvent.click(screen.getByRole("tab", { name: "En" }));
  expect(await screen.findByText("A company")).toBeTruthy();
});
