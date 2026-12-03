// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { createI18nProvider, renderAdmin } from "../../../scripts/test/admin-render";
import {
  DateField,
  Labeled,
  RecordContextProvider,
  ReferenceField,
  ResourceContextProvider,
  ResourceDefinitionContextProvider,
  SelectField,
  StatusField,
  type StatusChoice,
  testDataProvider,
  TextField,
  type I18nProvider,
} from "..";

afterEach(cleanup);

// resources.posts.* 키는 Task 13이 앱 카탈로그에 더한다. 여기서는 테스트가 직접 준다.
const messages: Record<string, string> = {
  "resources.posts.fields.title": "제목",
  "resources.posts.status.draft": "초안",
};

function i18n(locale: "ko" | "en" = "ko"): I18nProvider {
  const base = createI18nProvider();
  return {
    ...base,
    getLocale: () => locale,
    translate: (key, options) => messages[key] ?? base.translate(key, options),
  };
}

it("TextField는 값을, 비면 emptyText를 보인다", () => {
  renderAdmin(
    <RecordContextProvider value={{ id: 1, title: "안녕", body: "" }}>
      <TextField source="title" />
      <TextField source="body" emptyText="resources.posts.status.draft" />
    </RecordContextProvider>,
    { i18nProvider: i18n() },
  );
  expect(screen.getByText("안녕")).toBeTruthy();
  expect(screen.getByText("초안")).toBeTruthy();
});

it("DateField는 showTime에 따라 날짜·시간을 현재 로케일로 서식한다", () => {
  const value = "2026-11-28T09:30:00Z";
  const date = new Date(value);
  for (const [locale, tag] of [
    ["ko", "ko-KR"],
    ["en", "en-US"],
  ] as const) {
    renderAdmin(
      <RecordContextProvider value={{ id: 1, publishedAt: value }}>
        <DateField source="publishedAt" />
        <DateField source="publishedAt" showTime />
      </RecordContextProvider>,
      { i18nProvider: i18n(locale) },
    );
    expect(screen.getByText(date.toLocaleDateString(tag))).toBeTruthy();
    expect(screen.getByText(date.toLocaleString(tag))).toBeTruthy();
    cleanup();
  }
});

it("SelectField는 선택지 이름을 번역해 보인다", () => {
  renderAdmin(
    <RecordContextProvider value={{ id: 1, status: "draft" }}>
      <SelectField
        source="status"
        choices={[
          { id: "draft", name: "resources.posts.status.draft" },
          { id: "published", name: "resources.posts.status.published" },
        ]}
      />
    </RecordContextProvider>,
    { i18nProvider: i18n() },
  );
  expect(screen.getByText("초안")).toBeTruthy();
});

it("StatusField는 선택지 이름을 번역해 선택지 color의 Token으로 보이고, color가 없으면 기본색이다", () => {
  const choices: StatusChoice[] = [
    { id: "draft", name: "resources.posts.status.draft", color: "green" },
    { id: "other", name: "기타" },
  ];
  for (const [status, text, color] of [
    ["draft", "초안", "green"],
    ["other", "기타", "default"],
  ] as const) {
    renderAdmin(
      <RecordContextProvider value={{ id: 1, status }}>
        <StatusField source="status" choices={choices} />
      </RecordContextProvider>,
      { i18nProvider: i18n() },
    );
    const token = screen.getByText(text).closest(".astryx-token");
    expect(token?.getAttribute("data-color")).toBe(color);
    cleanup();
  }
});

it("ReferenceField는 참조 레코드를 getMany로 읽어 recordRepresentation으로 보이고 link={false}면 링크가 없다", async () => {
  const getMany = async () => ({ data: [{ id: 7, name: "홍길동" }] }) as never;
  const ui = (link?: false) => (
    <ResourceDefinitionContextProvider
      definitions={{ users: { name: "users", hasEdit: true, recordRepresentation: "name" } }}
    >
      <RecordContextProvider value={{ id: 1, authorId: 7 }}>
        <ReferenceField source="authorId" reference="users" {...(link === false ? { link } : {})} />
      </RecordContextProvider>
    </ResourceDefinitionContextProvider>
  );

  renderAdmin(ui(), { dataProvider: testDataProvider({ getMany }), i18nProvider: i18n() });
  expect((await screen.findByRole("link", { name: "홍길동" })).getAttribute("href")).toBe(
    "/users/7",
  );
  cleanup();

  renderAdmin(ui(false), { dataProvider: testDataProvider({ getMany }), i18nProvider: i18n() });
  expect(await screen.findByText("홍길동")).toBeTruthy();
  expect(screen.queryByRole("link")).toBeNull();
});

it("Labeled는 리소스 필드 라벨을 번역한다", () => {
  renderAdmin(
    <ResourceContextProvider value="posts">
      <RecordContextProvider value={{ id: 1, title: "안녕" }}>
        <Labeled>
          <TextField source="title" />
        </Labeled>
      </RecordContextProvider>
    </ResourceContextProvider>,
    { i18nProvider: i18n() },
  );
  expect(screen.getByText("제목")).toBeTruthy();
  expect(screen.getByText("안녕")).toBeTruthy();
});
