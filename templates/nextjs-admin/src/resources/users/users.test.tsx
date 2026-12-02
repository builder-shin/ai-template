// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Resource } from "@/admin";
import { createAuthProvider } from "@/providers/auth";
import { createDataProvider } from "@/providers/data";
import type { PermissionCode } from "@/providers/identity";
import { createI18nProvider, renderAdminApp, toastTexts } from "../../../scripts/test/admin-render";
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
const role = { type: "roles", id: "r1", attributes: { name: "admin" } };
const lastAdmin = {
  type: "users",
  id: "u2",
  attributes: {
    email: "last@example.com",
    name: "마지막 관리자",
    locale: "ko",
    status: "active",
    emailVerifiedAt: "2026-11-01T00:00:00Z",
    createdAt: "2026-11-01T00:00:00Z",
    updatedAt: "2026-11-01T00:00:00Z",
  },
  relationships: { roles: { data: [{ type: "roles", id: "r1" }] } },
};

const deletedUser = {
  ...lastAdmin,
  id: "u4",
  attributes: {
    ...lastAdmin.attributes,
    email: "gone@example.com",
    name: "탈퇴한 사용자",
    status: "deleted",
  },
};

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
    case "GET /bff/api/users":
      return json(200, { data: [lastAdmin, deletedUser], meta: { page: { total: 2 } } });
    case "GET /bff/api/users/u2":
      return json(200, { data: lastAdmin });
    case "GET /bff/api/roles":
      return json(200, { data: [role], meta: { page: { total: 1 } } });
    case "DELETE /bff/api/users/u2":
      return json(422, {
        errors: [{ status: "422", code: "role.last_admin_protected", title: "Last admin" }],
      });
    case "POST /bff/api/users":
      return json(201, { data: { ...lastAdmin, id: "u3" } });
    case "GET /bff/api/users/u3":
      return json(200, { data: { ...lastAdmin, id: "u3" } });
    case "GET /bff/api/users/u4":
      return json(200, { data: deletedUser });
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

const manager: PermissionCode[] = ["admin:access", "users:read", "users:manage", "roles:read"];

it("users:read만 있으면 목록·상세만 보이고 편집·삭제·생성 버튼이 없다", async () => {
  const { t, user } = setup("/users", ["admin:access", "users:read"]);
  const row = (await screen.findByText("마지막 관리자")).closest("tr")!;
  expect(within(row).getByText("last@example.com")).toBeTruthy();
  expect(within(row).getByText(t("resources.users.status.active"))).toBeTruthy();
  expect(await within(row).findByText("admin")).toBeTruthy();
  expect(screen.queryByRole("link", { name: t("ra.action.create") })).toBeNull();

  await user.click(row);
  const main = await screen.findByRole("main");
  await waitFor(() => expect(within(main).getAllByText("last@example.com").length).toBe(1));
  expect(await within(main).findByText("admin")).toBeTruthy();
  expect(screen.queryByRole("link", { name: t("ra.action.edit") })).toBeNull();
  expect(screen.queryByRole("link", { name: t("ra.action.create") })).toBeNull();
});

it("users:read만 있으면 편집 경로는 접근 거부이고 저장·삭제 버튼이 없다", async () => {
  // Show에는 삭제 버튼이 원래 없으므로 삭제를 막는 곳은 편집 화면이다.
  const { t, sent } = setup("/users/u2", ["admin:access", "users:read"]);
  expect(await screen.findByText(t("ra.page.access_denied"))).toBeTruthy();
  expect(screen.queryByRole("button", { name: t("ra.action.delete") })).toBeNull();
  expect(screen.queryByRole("button", { name: t("ra.action.save") })).toBeNull();
  expect(sent().filter((call) => call.method !== "GET")).toEqual([]);
});

it("users:manage만 있고 users:read가 없으면 만들기 화면은 접근 거부다", async () => {
  // 만든 뒤 ra 기본 redirect는 편집 화면(GET {id}, users:read)이라 미리 막는다.
  const { t, sent } = setup("/users/create", ["admin:access", "users:manage"]);
  expect(await screen.findByText(t("ra.page.access_denied"))).toBeTruthy();
  expect(screen.queryByRole("button", { name: t("ra.action.save") })).toBeNull();
  expect(sent().filter((call) => call.method !== "GET")).toEqual([]);
});

it("마지막 관리자 삭제가 422면 오류 문구를 보이고 행이 남는다", async () => {
  // ra-core는 실패한 mutation 오류를 console.error로 남긴다. 기대한 오류라 숨긴다.
  const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const { t, sent, user } = setup("/users/u2", manager);
  await user.click(await screen.findByRole("button", { name: t("ra.action.delete") }));
  await user.click(
    await screen.findByRole("button", { name: t("ra.action.confirm"), hidden: true }),
  );

  await waitFor(() =>
    expect(toastTexts(t("errors.role.last_admin_protected")).length).toBeGreaterThan(0),
  );
  expect(sent().filter((call) => call.method === "DELETE")).toHaveLength(1);
  await user.click(screen.getByRole("link", { name: t("resources.users.name", 2) }));
  expect(await screen.findByText("마지막 관리자")).toBeTruthy();
  expect(error).toHaveBeenCalled();
});

it("사용자 목록의 행 메뉴는 탈퇴한 사용자에 삭제가 없고 활성 사용자에는 있다", async () => {
  const { t, user } = setup("/users", manager);
  const menuOf = async (name: string) => {
    const row = (await screen.findByText(name)).closest("tr")!;
    await user.click(
      await within(row).findByRole("button", { name: t("app.row.actions", { name }) }),
    );
    return screen.findByRole("menu");
  };
  const activeMenu = await menuOf("마지막 관리자");
  expect(
    await within(activeMenu).findByRole("menuitem", { name: t("ra.action.delete") }),
  ).toBeTruthy();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

  // 서버는 탈퇴한 사용자 삭제를 409로 거절한다. 보기·편집 항목이 다 나온 뒤에 본다.
  const deletedMenu = await menuOf("탈퇴한 사용자");
  await waitFor(() => expect(within(deletedMenu).getAllByRole("menuitem")).toHaveLength(2));
  expect(within(deletedMenu).queryByRole("menuitem", { name: t("ra.action.delete") })).toBeNull();
});

it("역할을 고르지 않고 만들면 relationships 없이 보내고 비밀번호를 URL에 싣지 않는다", async () => {
  const { t, sent, user } = setup("/users/create", manager);
  const password = "new-user-password"; // betterleaks:allow 사유: 단위 테스트 값
  // 비워 두면 기본 역할을 받는다는 것을 칸 아래에 알린다.
  expect(await screen.findByText(t("resources.users.helpers.roleIds"))).toBeTruthy();
  await user.type(
    await screen.findByRole("textbox", {
      name: new RegExp(`^${t("resources.users.fields.email")}`),
    }),
    "new@example.com",
  );
  await user.type(
    screen.getByLabelText(new RegExp(`^${t("resources.users.fields.password")}`), {
      selector: "input",
    }),
    password,
  );
  await user.click(screen.getByRole("button", { name: t("ra.action.save") }));

  await waitFor(() => expect(sent().some((call) => call.method === "POST")).toBe(true));
  const post = sent().find((call) => call.method === "POST")!;
  expect(post.body).toEqual({
    data: { type: "users", attributes: { email: "new@example.com", password } },
  });
  expect(sent().some((call) => call.url.includes(password))).toBe(false);
});

it("만들기 화면의 이메일·비밀번호는 관리자 자신의 저장된 로그인으로 자동 완성하지 않는다", async () => {
  const { t } = setup("/users/create", manager);
  const emailInput = await screen.findByRole("textbox", {
    name: new RegExp(`^${t("resources.users.fields.email")}`),
  });
  const passwordInput = screen.getByLabelText(
    new RegExp(`^${t("resources.users.fields.password")}`),
    { selector: "input" },
  );
  expect(emailInput.getAttribute("autocomplete")).toBe("off");
  expect(passwordInput.getAttribute("autocomplete")).toBe("new-password");
});

it("탈퇴한 사용자의 편집 화면은 상태를 탈퇴로 보이고 탈퇴는 고를 수 없다", async () => {
  const { t, user } = setup("/users/u4", manager);
  const status = await screen.findByRole("combobox", {
    name: new RegExp(`^${t("resources.users.fields.status")}`),
  });
  await waitFor(() => expect(status.textContent).toContain(t("resources.users.status.deleted")));
  await user.click(status);
  const deleted = await screen.findByRole("option", {
    name: t("resources.users.status.deleted"),
    hidden: true,
  });
  expect(deleted.getAttribute("aria-disabled")).toBe("true");
});
