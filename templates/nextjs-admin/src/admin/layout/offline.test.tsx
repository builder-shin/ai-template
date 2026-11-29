// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { onlineManager } from "@tanstack/react-query";
import type { ReactElement } from "react";
import {
  memoryDataProvider,
  renderAdmin,
  renderAdminApp,
} from "../../../scripts/test/admin-render";
import {
  AutocompleteInput,
  Edit,
  Form,
  InfiniteList,
  List,
  RecordContextProvider,
  ReferenceInput,
  ReferenceManyCount,
  Resource,
  Show,
  SimpleForm,
  SimpleShowLayout,
  TextField,
  TextInput,
} from "..";

const offlineText = "연결되어 있지 않아 데이터를 받지 못했습니다.";
afterEach(() => {
  onlineManager.setOnline(true);
  cleanup();
});

const db = () => memoryDataProvider({ posts: [{ id: 1, title: "Hello" }] });

it.each<[string, string, Record<string, () => ReactElement>]>([
  [
    "List",
    "/posts",
    {
      list: () => (
        <List>
          <TextField source="title" />
        </List>
      ),
    },
  ],
  [
    // react-admin처럼 멈춘 요청은 emptyWhileLoading이어도 비우지 않고 Offline을 보인다.
    "List emptyWhileLoading",
    "/posts",
    {
      list: () => (
        <List emptyWhileLoading>
          <TextField source="title" />
        </List>
      ),
    },
  ],
  [
    "InfiniteList",
    "/posts",
    {
      list: () => (
        <InfiniteList>
          <TextField source="title" />
        </InfiniteList>
      ),
    },
  ],
  [
    "Show",
    "/posts/1/show",
    {
      show: () => (
        <Show>
          <SimpleShowLayout>
            <TextField source="title" />
          </SimpleShowLayout>
        </Show>
      ),
    },
  ],
  [
    "Edit",
    "/posts/1",
    {
      edit: () => (
        <Edit>
          <SimpleForm>
            <TextInput source="title" />
          </SimpleForm>
        </Edit>
      ),
    },
  ],
])("%s는 연결이 없어 첫 요청이 멈추면 기본 Offline을 보인다", async (_name, path, views) => {
  onlineManager.setOnline(false);
  const props = Object.fromEntries(
    Object.entries(views).map(([key, View]) => [key, <View key={key} />]),
  );
  renderAdminApp(<Resource name="posts" {...props} />, { dataProvider: db(), path });
  expect(await screen.findByText(offlineText)).toBeTruthy();
  expect(screen.queryByText("Hello")).toBeNull();
});

it("AutocompleteInput은 선택지 요청이 연결 없이 멈추면 자기 inline Offline을 보인다", async () => {
  onlineManager.setOnline(false);
  // ReferenceInput의 offline을 꺼서 AutocompleteInput 자신의 분기를 본다.
  renderAdmin(
    <Form record={{ id: 1, tagId: 2 }}>
      <ReferenceInput source="tagId" reference="tags" offline={false}>
        <AutocompleteInput />
      </ReferenceInput>
    </Form>,
    { dataProvider: memoryDataProvider({ tags: [{ id: 2, name: "news" }] }) },
  );
  expect(await screen.findByText(offlineText)).toBeTruthy();
  expect(screen.queryByRole("combobox")).toBeNull();
});

it("ReferenceManyCount의 inline Offline은 Text(span) 안에서 phrasing 요소다", async () => {
  onlineManager.setOnline(false);
  renderAdmin(
    <RecordContextProvider value={{ id: 1 }}>
      <ReferenceManyCount reference="comments" target="post_id" />
    </RecordContextProvider>,
  );
  const message = await screen.findByText(offlineText);
  const root = message.closest("span")!.parentElement!.closest("span")!;
  expect(root.querySelector("div")).toBeNull();
});
