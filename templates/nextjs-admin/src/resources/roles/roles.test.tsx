// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Resource } from "@/admin";
import { createAuthProvider } from "@/providers/auth";
import { createDataProvider } from "@/providers/data";
import type { PermissionCode } from "@/providers/identity";
import { createI18nProvider, renderAdminApp } from "../../../scripts/test/admin-render";
import { declarations, resources } from "..";

beforeEach(() => {
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/vnd.api+json" },
  });
const roleOf = (id: string, name: string, isSystem: boolean, permissions: string[]) => ({
  type: "roles",
  id,
  attributes: {
    name,
    description: `${name} 설명`,
    permissions,
    isSystem,
    createdAt: "2026-11-01T00:00:00Z",
    updatedAt: "2026-11-01T00:00:00Z",
  },
});
const member = roleOf("r-member", "member", true, ["posts:create"]);
const editor = roleOf("r-editor", "editor", false, ["posts:create"]);
const permissionList = [
  {
    type: "permissions",
    id: "posts:create",
    attributes: { description: "Write posts.", group: "posts" },
  },
  {
    type: "permissions",
    id: "posts:manage",
    attributes: { description: "Manage every post, including drafts.", group: "posts" },
  },
];

function respond(url: URL, init: RequestInit, permissions: PermissionCode[]): Response {
  const route = `${init.method ?? "GET"} ${url.pathname}`;
  switch (route) {
    case "GET /bff/session":
      return Response.json({
        id: "u1",
        email: "me@example.com",
        name: "나",
        locale: "ko",
        permissions,
      });
    case "GET /bff/api/roles":
      return json(200, { data: [member, editor], meta: { page: { total: 2 } } });
    case "GET /bff/api/roles/r-member":
      return json(200, { data: member });
    case "GET /bff/api/roles/r-editor":
      return json(200, { data: editor });
    case "PATCH /bff/api/roles/r-editor": {
      const body = JSON.parse(String(init.body)) as { data: { attributes: object } };
      return json(200, {
        data: { ...editor, attributes: { ...editor.attributes, ...body.data.attributes } },
      });
    }
    // 권한 코드 id의 `:`는 dataProvider가 %3A로 인코딩해 보낸다.
    case "GET /bff/api/permissions/posts%3Acreate":
      return json(200, { data: permissionList.find((item) => item.id === "posts:create") });
    case "GET /bff/api/permissions":
      return json(200, { data: permissionList, meta: { page: { total: permissionList.length } } });
    default:
      return json(404, { errors: [{ status: "404", code: "resource.not_found", title: "x" }] });
  }
}

function setup(path: string, permissions: PermissionCode[]) {
  const i18nProvider = createI18nProvider();
  const fetch = vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(respond(new URL(String(input), "http://admin.test"), init ?? {}, permissions)),
  );
  const options = { declarations, locale: () => "ko", fetch: fetch as typeof globalThis.fetch };
  renderAdminApp(
    resources.map((resource) => <Resource key={resource.name} {...resource} />),
    {
      dataProvider: createDataProvider({ ...options, translate: i18nProvider.translate }),
      authProvider: createAuthProvider(options),
      i18nProvider,
      path,
    },
  );
  const sent = () =>
    fetch.mock.calls.map(([input, init]) => ({
      method: init?.method ?? "GET",
      url: String(input),
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    }));
  return { t: i18nProvider.translate, sent, user: userEvent.setup() };
}

const manager: PermissionCode[] = ["admin:access", "roles:read", "roles:manage"];

it("시스템 역할은 삭제 버튼이 없다", async () => {
  const { t } = setup("/roles/r-member", manager);
  const main = await screen.findByRole("main");
  await within(main).findByDisplayValue("member");
  // 같은 canAccess 경로로 그리는 상단 보기 링크와 권한 목록까지 그린 뒤에 본다. 일찍 보면 버튼이 없어도 통과한다.
  await screen.findByRole("link", { name: t("ra.action.show") });
  await within(main).findByRole("checkbox", { name: "Write posts." });
  expect(screen.getByRole("button", { name: t("ra.action.save") })).toBeTruthy();
  expect(screen.queryByRole("button", { name: t("ra.action.delete") })).toBeNull();
  expect(within(main).getByDisplayValue("member").hasAttribute("readonly")).toBe(true);
  cleanup();

  // 대조: 일반 역할에는 삭제 버튼이 있다.
  setup("/roles/r-editor", manager);
  expect(await screen.findByRole("button", { name: t("ra.action.delete") })).toBeTruthy();
  expect(screen.getByDisplayValue("editor").hasAttribute("readonly")).toBe(false);
});

it("역할 목록의 행 메뉴는 시스템 역할에 삭제가 없고 일반 역할에는 있다", async () => {
  const { t, user } = setup("/roles", manager);
  const menuOf = async (name: string) => {
    const row = (await screen.findByText(name)).closest("tr")!;
    await user.click(
      await within(row).findByRole("button", { name: t("app.row.actions", { name }) }),
    );
    return screen.findByRole("menu");
  };
  // 대조를 먼저 본다: 일반 역할은 권한 확인 뒤 삭제 항목이 생긴다.
  const editorMenu = await menuOf("editor");
  expect(
    await within(editorMenu).findByRole("menuitem", { name: t("ra.action.delete") }),
  ).toBeTruthy();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

  // 같은 권한 확인으로 그리는 보기·편집 항목이 다 나온 뒤에 본다. 일찍 보면 항목이 없어도 통과한다.
  const memberMenu = await menuOf("member");
  await waitFor(() => expect(within(memberMenu).getAllByRole("menuitem")).toHaveLength(2));
  expect(within(memberMenu).queryByRole("menuitem", { name: t("ra.action.delete") })).toBeNull();
});

it("역할 편집에서 권한을 고르면 permissions 배열을 보낸다", async () => {
  const { sent, t, user } = setup("/roles/r-editor", manager);
  const write = await screen.findByRole("checkbox", { name: "Write posts." });
  await waitFor(() => expect((write as HTMLInputElement).checked).toBe(true));
  await user.click(screen.getByRole("checkbox", { name: "Manage every post, including drafts." }));
  await user.click(screen.getByRole("button", { name: t("ra.action.save") }));

  await waitFor(() => expect(sent().some((call) => call.method === "PATCH")).toBe(true));
  const patch = sent().find((call) => call.method === "PATCH")!;
  expect(patch.body.data.type).toBe("roles");
  expect(Object.keys(patch.body.data.attributes)).toEqual(["permissions"]);
  expect([...patch.body.data.attributes.permissions].sort()).toEqual([
    "posts:create",
    "posts:manage",
  ]);
});

it("roles:read만 있으면 생성·편집 버튼이 없다", async () => {
  const { t, user } = setup("/roles", ["admin:access", "roles:read"]);
  const row = (await screen.findByText("editor")).closest("tr")!;
  expect(within(row).getByText("editor 설명")).toBeTruthy();
  // 정렬 키가 아닌 설명 열 머리글은 정렬 버튼이 아니다.
  expect(screen.getByRole("button", { name: t("resources.roles.fields.name") })).toBeTruthy();
  expect(
    screen.queryByRole("button", { name: t("resources.roles.fields.description") }),
  ).toBeNull();
  expect(await within(row).findByText("Write posts.")).toBeTruthy();
  expect(screen.queryByRole("link", { name: t("ra.action.create") })).toBeNull();

  await user.click(row);
  const main = await screen.findByRole("main");
  expect(await within(main).findByText("Write posts.")).toBeTruthy();
  expect(within(main).getByText("posts")).toBeTruthy();
  expect(screen.queryByRole("link", { name: t("ra.action.edit") })).toBeNull();
  expect(screen.queryByRole("button", { name: t("ra.action.delete") })).toBeNull();
  expect(screen.queryByRole("link", { name: t("ra.action.create") })).toBeNull();
});

it("roles:manage만 있고 roles:read가 없으면 편집·만들기 화면은 접근 거부다", async () => {
  // 편집·만들기 화면은 역할·권한 목록을 읽어(roles:read) 403으로 끝나지 않게 미리 막는다.
  const { t } = setup("/roles/r-editor", ["admin:access", "roles:manage"]);
  expect(await screen.findByText(t("ra.page.access_denied"))).toBeTruthy();
  expect(screen.queryByRole("button", { name: t("ra.action.save") })).toBeNull();
  cleanup();
  setup("/roles/create", ["admin:access", "roles:manage"]);
  expect(await screen.findByText(t("ra.page.access_denied"))).toBeTruthy();
});

it("`:`가 든 권한 id의 상세는 %3A로 인코딩한 경로를 읽는다", async () => {
  const { sent } = setup("/permissions/posts%3Acreate/show", ["admin:access", "roles:read"]);
  const main = await screen.findByRole("main");
  expect(await within(main).findByText("Write posts.")).toBeTruthy();
  expect(sent().map((call) => call.url)).toContain("/bff/api/permissions/posts%3Acreate");
});

it("권한 목록은 읽기만 하고 내보내기 버튼이 없다", async () => {
  const { t } = setup("/permissions", ["admin:access", "roles:read"]);
  expect(await screen.findByText("Write posts.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: t("ra.action.export") })).toBeNull();
});
