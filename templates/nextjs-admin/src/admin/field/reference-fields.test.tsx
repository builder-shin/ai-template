// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  memoryDataProvider,
  renderAdmin,
  renderAdminApp,
} from "../../../scripts/test/admin-render";
import {
  ArrayField,
  ChipField,
  Count,
  DataTable,
  RecordContextProvider,
  ReferenceArrayField,
  ReferenceManyCount,
  ReferenceManyField,
  ReferenceOneField,
  Resource,
  ResourceContextProvider,
  Show,
  SingleFieldList,
  TextField,
  TranslatableFields,
  useRecordContext,
  type RaRecord,
} from "..";

afterEach(cleanup);

const db = () => ({
  posts: [
    { id: 1, title: "Hello", tag_ids: [1, 2] },
    { id: 2, title: "World", tag_ids: [] },
  ],
  tags: [
    { id: 1, name: "tech" },
    { id: 2, name: "news" },
    { id: 3, name: "misc" },
  ],
  comments: [
    { id: 1, post_id: 1, body: "First comment" },
    { id: 2, post_id: 1, body: "Second comment" },
    { id: 3, post_id: 2, body: "Other post comment" },
    { id: 4, post_id: 11, body: "Eleven comment" },
  ],
  post_details: [{ id: 7, post_id: 1, summary: "Detail of Hello" }],
});

const showPost = (field: React.ReactNode, dataProvider = memoryDataProvider(db())) => {
  const PostShow = () => <Show>{field}</Show>;
  renderAdminApp(
    <>
      <Resource name="posts" show={PostShow} />
      <Resource name="tags" recordRepresentation="name" />
      <Resource name="comments" />
    </>,
    { dataProvider, path: "/posts/1/show" },
  );
  return dataProvider;
};

it("ReferenceArrayField는 getMany 한 번으로 칩 목록을 보이고 각 칩은 편집 링크다", async () => {
  const dataProvider = memoryDataProvider(db());
  const getMany = vi.spyOn(dataProvider, "getMany");
  showPost(<ReferenceArrayField reference="tags" source="tag_ids" />, dataProvider);

  const tech = await screen.findByText("tech");
  expect(screen.getByText("news")).toBeTruthy();
  expect(screen.queryByText("misc")).toBeNull();
  expect(tech.closest("a")?.getAttribute("href")).toBe("/tags/1");
  expect(screen.getByText("news").closest("a")?.getAttribute("href")).toBe("/tags/2");
  expect(getMany).toHaveBeenCalledTimes(1);
  expect(getMany).toHaveBeenCalledWith("tags", expect.objectContaining({ ids: [1, 2] }));
});

it("SingleFieldList의 기본 칩은 요소 recordRepresentation을 그대로 그린다", async () => {
  const TagName = () => <em>{useRecordContext()?.name as string}</em>;
  const PostShow = () => (
    <Show>
      <ReferenceArrayField reference="tags" source="tag_ids" />
    </Show>
  );
  renderAdminApp(
    <>
      <Resource name="posts" show={PostShow} />
      <Resource name="tags" recordRepresentation={<TagName />} />
    </>,
    { dataProvider: memoryDataProvider(db()), path: "/posts/1/show" },
  );
  const tech = await screen.findByText("tech");
  expect(tech.tagName).toBe("EM");
  expect(tech.closest("a")?.getAttribute("href")).toBe("/tags/1");
  expect(screen.queryByText("[object Object]")).toBeNull();
});

it("ReferenceManyField는 target 필터로 getManyReference를 부르고 결과를 DataTable로 보인다", async () => {
  const dataProvider = memoryDataProvider(db());
  const getManyReference = vi.spyOn(dataProvider, "getManyReference");
  showPost(
    <ReferenceManyField reference="comments" target="post_id">
      <DataTable bulkActionButtons={false}>
        <DataTable.Col source="body" />
      </DataTable>
    </ReferenceManyField>,
    dataProvider,
  );

  expect(await screen.findByText("First comment")).toBeTruthy();
  expect(screen.getByText("Second comment")).toBeTruthy();
  expect(screen.queryByText("Other post comment")).toBeNull();
  expect(screen.queryByText("Eleven comment")).toBeNull();
  expect(screen.getByRole("table")).toBeTruthy();
  expect(getManyReference).toHaveBeenCalledWith(
    "comments",
    expect.objectContaining({ target: "post_id", id: 1, pagination: { page: 1, perPage: 25 } }),
  );
});

it("ReferenceManyCount는 total을 숫자로 보이고 link면 대상 목록 필터 URL이다", async () => {
  showPost(
    <>
      <ReferenceManyCount reference="comments" target="post_id" />
      <ReferenceManyCount reference="comments" target="post_id" link filter={{ body: "comment" }} />
    </>,
  );

  await waitFor(() => expect(screen.getAllByText("2")).toHaveLength(2));
  const link = screen.getByRole("link", { name: "2" });
  expect(link.getAttribute("href")).toBe(
    `/comments?filter=${encodeURIComponent(JSON.stringify({ body: "comment", post_id: 1 }))}`,
  );
});

it("ReferenceOneField는 첫 참조 레코드를 보인다", async () => {
  showPost(
    <ReferenceOneField reference="post_details" target="post_id" link={false}>
      <TextField source="summary" />
    </ReferenceOneField>,
  );
  expect(await screen.findByText("Detail of Hello")).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Detail of Hello" })).toBeNull();
});

it("ReferenceOneField는 참조가 없으면 empty 문구를 보인다", async () => {
  const PostShow = () => (
    <Show>
      <ReferenceOneField reference="post_details" target="post_id" empty="없음">
        <TextField source="summary" />
      </ReferenceOneField>
    </Show>
  );
  renderAdminApp(<Resource name="posts" show={PostShow} />, {
    dataProvider: memoryDataProvider(db()),
    path: "/posts/2/show",
  });
  expect(await screen.findByText("없음")).toBeTruthy();
});

it("ArrayField는 배열 값을 목록 문맥으로 SingleFieldList에 준다", async () => {
  const record: RaRecord = { id: 1, tags: [{ name: "dolor" }, { name: "sit" }] };
  renderAdmin(
    <ResourceContextProvider value="posts">
      <RecordContextProvider value={record}>
        <ArrayField source="tags">
          <SingleFieldList linkType={false}>
            <ChipField source="name" />
          </SingleFieldList>
        </ArrayField>
        <ArrayField source="missing">
          <SingleFieldList empty="빈 목록" />
        </ArrayField>
      </RecordContextProvider>
    </ResourceContextProvider>,
  );
  expect(await screen.findByText("dolor")).toBeTruthy();
  expect(screen.getByText("sit")).toBeTruthy();
  expect(screen.queryByRole("link")).toBeNull();
  expect(screen.getByText("빈 목록")).toBeTruthy();
});

it("Count는 resource의 total을 보이고 link면 필터 목록 URL이다", async () => {
  const PostList = () => (
    <>
      <Count />
      <Count resource="comments" filter={{ post_id: 2 }} link />
    </>
  );
  renderAdminApp(<Resource name="posts" list={PostList} />, {
    dataProvider: memoryDataProvider(db()),
    path: "/posts",
  });
  expect(await screen.findByText("2")).toBeTruthy();
  const link = await screen.findByRole("link", { name: "1" });
  expect(link.getAttribute("href")).toBe(
    `/comments?filter=${encodeURIComponent(JSON.stringify({ post_id: 2 }))}`,
  );
});

it("TranslatableFields는 탭을 바꾸면 그 로케일 값을 보인다", async () => {
  const record: RaRecord = { id: 1, title: { en: "Hello", fr: "Bonjour" } };
  renderAdmin(
    <ResourceContextProvider value="posts">
      <RecordContextProvider value={record}>
        <TranslatableFields locales={["en", "fr"]} defaultLocale="en">
          <TextField source="title" />
        </TranslatableFields>
      </RecordContextProvider>
    </ResourceContextProvider>,
  );
  expect(screen.getByText("Hello")).toBeTruthy();
  expect(screen.queryByText("Bonjour")).toBeNull();
  expect(screen.getByRole("tab", { name: "En" }).getAttribute("aria-selected")).toBe("true");

  await userEvent.click(screen.getByRole("tab", { name: "Fr" }));
  expect(await screen.findByText("Bonjour")).toBeTruthy();
  expect(screen.queryByText("Hello")).toBeNull();
  expect(screen.getByRole("tabpanel").id).toBe("translatable-content-fr");
});
