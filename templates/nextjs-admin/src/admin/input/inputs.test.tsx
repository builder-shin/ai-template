// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useWatch } from "react-hook-form";
import { createI18nProvider, renderAdmin } from "../../../scripts/test/admin-render";
import {
  CreateBase,
  Form,
  HttpError,
  ResourceContextProvider,
  SearchInput,
  SelectInput,
  testDataProvider,
  TextInput,
  type I18nProvider,
} from "..";

afterEach(cleanup);

// resources.posts.* 키는 Task 13이 앱 카탈로그에 더한다. 여기서는 테스트가 직접 준다.
const messages: Record<string, string> = {
  "resources.posts.fields.title": "제목",
  "resources.posts.fields.body": "본문",
  "resources.posts.fields.status": "상태",
  "resources.posts.status.draft": "초안",
  "resources.posts.status.published": "게시됨",
};

function i18n(): I18nProvider {
  const base = createI18nProvider();
  return {
    ...base,
    translate: (key, options) => messages[key] ?? base.translate(key, options),
  };
}

function Value({ source }: { source: string }) {
  const value = useWatch({ name: source });
  return <output aria-label="value">{JSON.stringify(value ?? null)}</output>;
}

it("TextInput은 multiline이면 여러 줄 입력이고 서버 필드 오류를 status로 보인다", async () => {
  // ra-core useDataProvider는 개발 모드에서 거절된 요청을 console.error로 남긴다.
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const create = async () => {
    throw new HttpError("invalid", 422, { errors: { title: "제목이 너무 깁니다" } });
  };
  renderAdmin(
    <CreateBase resource="posts">
      <Form>
        <TextInput source="title" />
        <TextInput source="body" multiline />
        <button type="submit">save</button>
      </Form>
    </CreateBase>,
    { dataProvider: testDataProvider({ create: create as never }), i18nProvider: i18n() },
  );
  const user = userEvent.setup();

  expect(screen.getByLabelText(/본문/).tagName).toBe("TEXTAREA");
  expect(screen.getByLabelText(/제목/).tagName).toBe("INPUT");
  await user.type(screen.getByLabelText(/제목/), "긴 제목");
  await user.click(screen.getByRole("button", { name: "save" }));

  expect(await screen.findByText("제목이 너무 깁니다")).toBeTruthy();
  expect(error).toHaveBeenCalledWith(expect.objectContaining({ status: 422 }));
  error.mockRestore();
});

it("SelectInput은 선택지를 번역하고 필수가 아니면 지울 수 있다", async () => {
  renderAdmin(
    <ResourceContextProvider value="posts">
      <Form>
        <SelectInput
          source="status"
          choices={[
            { id: "draft", name: "resources.posts.status.draft" },
            { id: "published", name: "resources.posts.status.published" },
          ]}
        />
        <Value source="status" />
      </Form>
    </ResourceContextProvider>,
    { i18nProvider: i18n() },
  );
  const user = userEvent.setup();

  await user.click(screen.getByRole("combobox", { name: /상태/ }));
  await user.click(await screen.findByRole("option", { name: "게시됨", hidden: true }));
  expect(screen.getByLabelText("value").textContent).toBe('"published"');

  await user.click(screen.getByRole("button", { name: /clear|지우기/i, hidden: true }));
  // emptyValue("")는 ra-core 기본 parse를 거쳐 null로 저장된다(react-admin과 같다).
  expect(screen.getByLabelText("value").textContent).toBe("null");
});

it("SelectInput은 emptyText가 없으면 Astryx 기본 자리표시자를, 있으면 그 문구를 보인다", () => {
  const choices = [{ id: "draft", name: "resources.posts.status.draft" }];
  renderAdmin(
    <ResourceContextProvider value="posts">
      <Form>
        <SelectInput source="status" choices={choices} />
        <SelectInput source="kind" label="종류" choices={choices} emptyText="모두" />
      </Form>
    </ResourceContextProvider>,
    { i18nProvider: i18n() },
  );
  // 빈 문자열 자리표시자면 값 없는 트리거의 너비가 0이 된다.
  expect(screen.getByRole("combobox", { name: /상태/ }).textContent).toMatch(/\S/);
  expect(screen.getByRole("combobox", { name: /상태/ }).textContent).not.toContain("모두");
  expect(screen.getByRole("combobox", { name: /종류/ }).textContent).toContain("모두");
});

it("SearchInput은 라벨 없이 ra.action.search 자리표시자를 쓴다", () => {
  renderAdmin(
    <ResourceContextProvider value="posts">
      <Form>
        <SearchInput source="q" alwaysOn />
      </Form>
    </ResourceContextProvider>,
    { i18nProvider: i18n() },
  );
  const input = screen.getByRole("searchbox", { name: "검색" });
  expect(input.getAttribute("placeholder")).toBe("검색");
});
