// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { memoryDataProvider, renderAdminApp } from "../../../scripts/test/admin-render";
import {
  Edit,
  required,
  Resource,
  Show,
  TabbedForm,
  TabbedShowLayout,
  TextField,
  TextInput,
  useLocation,
} from "..";

afterEach(cleanup);

const db = () => ({
  posts: [{ id: 1, title: "Hello", teaser: "First teaser", body: "Body text" }],
});

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

const where = () => screen.getByTestId("where").textContent;

function renderPosts(pages: { edit?: () => ReactNode; show?: () => ReactNode }, path: string) {
  const dataProvider = memoryDataProvider(db());
  const update = vi.spyOn(dataProvider, "update");
  renderAdminApp(
    <Resource
      name="posts"
      list={() => <p>posts list</p>}
      {...(pages.edit ? { edit: pages.edit } : {})}
      {...(pages.show ? { show: pages.show } : {})}
    />,
    { dataProvider, path },
  );
  return { update, user: userEvent.setup() };
}

const PostEdit = () => (
  // 저장을 바로 부르도록 pessimistic이다. 위치는 aside로 본다.
  <Edit mutationMode="pessimistic" aside={<Where />}>
    <TabbedForm>
      <TabbedForm.Tab label="summary">
        <TextInput source="title" />
      </TabbedForm.Tab>
      <TabbedForm.Tab label="body">
        <TextInput source="teaser" validate={required()} />
      </TabbedForm.Tab>
    </TabbedForm>
  </Edit>
);

it("TabbedForm은 탭을 바꿔도 다른 탭의 값을 지키고 저장에 모두 넘긴다", async () => {
  const { update, user } = renderPosts({ edit: PostEdit }, "/posts/1");
  const title = await screen.findByDisplayValue("Hello");
  await user.clear(title);
  await user.type(title, "New title");

  await user.click(screen.getByRole("link", { name: "body" }));
  // 고르지 않은 탭도 그려 두고 숨긴다. 입력이 폼에 남는다.
  // 머리가 링크 탐색이라 패널은 tabpanel이 아니라 탭 링크가 이름을 주는 region이다.
  expect(screen.queryAllByRole("tabpanel", { hidden: true })).toHaveLength(0);
  const panels = screen.getAllByRole("region", { hidden: true });
  expect(panels[1]!.getAttribute("aria-labelledby")).toBe(
    screen.getByRole("link", { name: "body" }).id,
  );
  await waitFor(() => expect(panels.map((panel) => panel.hidden)).toEqual([true, false]));
  expect(within(panels[0]!).getByDisplayValue("New title")).toBeTruthy();
  const teaser = within(panels[1]!).getByDisplayValue("First teaser");
  await user.clear(teaser);
  await user.type(teaser, "New teaser");

  await user.click(screen.getByRole("button", { name: "저장" }));
  await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
  expect(update.mock.calls[0]![1].data).toMatchObject({
    title: "New title",
    teaser: "New teaser",
  });
});

it("검증 오류가 있는 탭에 오류 표시를 단다", async () => {
  const { update, user } = renderPosts({ edit: PostEdit }, "/posts/1");
  await screen.findByDisplayValue("Hello");
  const summary = screen.getByRole("link", { name: "summary" });
  const body = screen.getByRole("link", { name: "body" });
  expect(within(body).queryByRole("img", { hidden: true })).toBeNull();

  await user.click(body);
  await user.clear(screen.getByDisplayValue("First teaser"));
  await user.click(screen.getByRole("button", { name: "저장" }));

  await waitFor(() => expect(within(body).getByRole("img", { hidden: true })).toBeTruthy());
  expect(within(summary).queryByRole("img", { hidden: true })).toBeNull();
  expect(update).not.toHaveBeenCalled();
});

it("syncWithLocation이면 두 번째 탭 경로가 /posts/1/1이다", async () => {
  const { user } = renderPosts({ edit: PostEdit }, "/posts/1");
  await screen.findByDisplayValue("Hello");
  const summary = screen.getByRole("link", { name: "summary" });
  const body = screen.getByRole("link", { name: "body" });
  expect(summary.getAttribute("href")).toBe("/posts/1");
  expect(body.getAttribute("href")).toBe("/posts/1/1");
  expect(summary.getAttribute("aria-current")).toBe("true");
  // 탭 탐색 줄은 Astryx 기본 이름("탭")을 가진다.
  expect(screen.getByRole("navigation", { name: "탭" })).toBeTruthy();

  await user.click(body);
  expect(where()).toBe("/posts/1/1");
  await waitFor(() => expect(body.getAttribute("aria-current")).toBe("true"));
  expect(summary.getAttribute("aria-current")).toBeNull();
});

it("TabbedShowLayout은 탭마다 Labeled 필드를 보인다", async () => {
  const PostShow = () => (
    <Show aside={<Where />}>
      <TabbedShowLayout>
        <TabbedShowLayout.Tab label="summary">
          <TextField source="title" />
        </TabbedShowLayout.Tab>
        <TabbedShowLayout.Tab label="body" path="body" count={2}>
          <TextField source="body" />
        </TabbedShowLayout.Tab>
      </TabbedShowLayout>
    </Show>
  );
  const { user } = renderPosts({ show: PostShow }, "/posts/1/show");

  expect(await screen.findByText("Hello")).toBeTruthy();
  // 라벨은 앱 카탈로그의 resources.posts.fields.* 번역이다.
  expect(screen.getByText("제목")).toBeTruthy();
  expect(screen.queryByText("Body text")).toBeNull();
  const body = screen.getByRole("link", { name: "body (2)" });
  expect(body.getAttribute("href")).toBe("/posts/1/show/body");

  await user.click(body);
  expect(where()).toBe("/posts/1/show/body");
  expect(await screen.findByText("Body text")).toBeTruthy();
  await waitFor(() => expect(body.getAttribute("aria-current")).toBe("true"));
  expect(screen.getByRole("link", { name: "summary" }).getAttribute("aria-current")).toBeNull();
  expect(screen.getByText("본문")).toBeTruthy();
  expect(screen.queryByText("Hello")).toBeNull();
});

it("syncWithLocation={false} TabbedForm은 tablist 탭으로 패널을 바꾸고 URL은 그대로다", async () => {
  const PostEditLocal = () => (
    <Edit mutationMode="pessimistic" aside={<Where />}>
      <TabbedForm syncWithLocation={false}>
        <TabbedForm.Tab label="summary">
          <TextInput source="title" />
        </TabbedForm.Tab>
        <TabbedForm.Tab label="body">
          <TextInput source="teaser" />
        </TabbedForm.Tab>
      </TabbedForm>
    </Edit>
  );
  const { user } = renderPosts({ edit: PostEditLocal }, "/posts/1");
  await screen.findByDisplayValue("Hello");
  const body = screen.getByRole("tab", { name: "body" });
  expect(screen.getByRole("tab", { name: "summary" }).getAttribute("aria-selected")).toBe("true");

  await user.click(body);
  await waitFor(() => expect(body.getAttribute("aria-selected")).toBe("true"));
  const panel = document.getElementById(body.getAttribute("aria-controls") ?? "");
  expect(panel?.getAttribute("role")).toBe("tabpanel");
  expect(panel?.hidden).toBe(false);
  expect(within(panel!).getByDisplayValue("First teaser")).toBeTruthy();
  expect(where()).toBe("/posts/1");
});

it("syncWithLocation={false} TabbedShowLayout은 고른 탭만 그리고 URL은 그대로다", async () => {
  const PostShowLocal = () => (
    <Show aside={<Where />}>
      <TabbedShowLayout syncWithLocation={false}>
        <TabbedShowLayout.Tab label="summary">
          <TextField source="title" />
        </TabbedShowLayout.Tab>
        <TabbedShowLayout.Tab label="body">
          <TextField source="body" />
        </TabbedShowLayout.Tab>
      </TabbedShowLayout>
    </Show>
  );
  const { user } = renderPosts({ show: PostShowLocal }, "/posts/1/show");
  expect(await screen.findByText("Hello")).toBeTruthy();
  const body = screen.getByRole("tab", { name: "body" });
  expect(body.getAttribute("href")).toBeNull();

  await user.click(body);
  expect(await screen.findByText("Body text")).toBeTruthy();
  expect(body.getAttribute("aria-selected")).toBe("true");
  // Astryx Tab이 tablist 안에서 여는 패널을 안다(없으면 개발 경고를 낸다).
  const panel = document.getElementById(body.getAttribute("aria-controls") ?? "");
  expect(panel?.getAttribute("role")).toBe("tabpanel");
  expect(within(panel!).getByText("Body text")).toBeTruthy();
  expect(screen.queryByText("Hello")).toBeNull();
  expect(where()).toBe("/posts/1/show");
});

it("syncWithLocation={false} TabbedShowLayout 둘이 한 화면에 있어도 탭 id가 겹치지 않는다", async () => {
  const Layout = ({ name }: { name: string }) => (
    <TabbedShowLayout syncWithLocation={false}>
      <TabbedShowLayout.Tab label={`${name} summary`}>
        <TextField source="title" />
      </TabbedShowLayout.Tab>
    </TabbedShowLayout>
  );
  const PostShowTwice = () => (
    <Show>
      <Layout name="first" />
      <Layout name="second" />
    </Show>
  );
  renderPosts({ show: PostShowTwice }, "/posts/1/show");
  const tabs = await screen.findAllByRole("tab");
  expect(new Set(tabs.map((tab) => tab.id)).size).toBe(2);
  for (const name of ["first", "second"]) {
    const tab = screen.getByRole("tab", { name: `${name} summary` });
    const panel = document.getElementById(tab.getAttribute("aria-controls") ?? "")!;
    expect(screen.getByRole("tabpanel", { name: `${name} summary` })).toBe(panel);
  }
});

it("syncWithLocation={false} TabbedForm 둘이 한 화면에 있어도 탭 id가 겹치지 않는다", async () => {
  const Form = ({ name }: { name: string }) => (
    <TabbedForm syncWithLocation={false}>
      <TabbedForm.Tab label={`${name} summary`}>
        <TextInput source="title" />
      </TabbedForm.Tab>
    </TabbedForm>
  );
  const PostEditTwice = () => (
    <Edit>
      <Form name="first" />
      <Form name="second" />
    </Edit>
  );
  renderPosts({ edit: PostEditTwice }, "/posts/1");
  const tabs = await screen.findAllByRole("tab");
  expect(new Set(tabs.map((tab) => tab.id)).size).toBe(2);
  for (const name of ["first", "second"]) {
    const tab = screen.getByRole("tab", { name: `${name} summary` });
    const panel = document.getElementById(tab.getAttribute("aria-controls") ?? "")!;
    expect(screen.getByRole("tabpanel", { name: `${name} summary` })).toBe(panel);
  }
});

it("TabbedFormView는 react-admin처럼 콘텐츠 탭에 syncWithLocation을 넘기지 않는다", async () => {
  const seen: Record<string, unknown>[] = [];
  const Custom = (props: Record<string, unknown>) => {
    if (props.intent === "content") seen.push(props);
    return <TabbedForm.Tab label="custom" {...props} />;
  };
  const PostEditCustom = () => (
    <Edit mutationMode="pessimistic">
      <TabbedForm>
        <Custom>
          <TextInput source="title" />
        </Custom>
      </TabbedForm>
    </Edit>
  );
  renderPosts({ edit: PostEditCustom }, "/posts/1");
  await screen.findByDisplayValue("Hello");
  expect(seen.length).toBeGreaterThan(0);
  expect(seen.every((props) => !("syncWithLocation" in props))).toBe(true);
  // 위치 맞춤은 문맥으로 알아 패널은 그대로 region이다.
  expect(screen.getAllByRole("region", { hidden: true }).length).toBeGreaterThan(0);
});
