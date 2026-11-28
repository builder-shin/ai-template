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
import { toIsoDateTime } from "./choices";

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
const actor = {
  type: "users",
  id: "u2",
  attributes: { email: "actor@example.com", name: "행위자", status: "active" },
};
const log = (id: string, targetType: string | null, targetId: string | null) => ({
  type: "audit-logs",
  id,
  attributes: {
    action: "user.deactivated",
    targetType,
    targetId,
    metadata: { reason: "test" },
    ipAddress: "203.0.113.7",
    createdAt: "2026-11-01T00:00:00Z",
  },
  relationships: { actor: { data: { type: "users", id: "u2" } } },
});
const logs = [log("a1", "users", "u9"), log("a2", null, null)];
const permissions: PermissionCode[] = ["admin:access", "audit-logs:read", "users:read"];

function respond(url: URL, init: RequestInit): Response {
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
    case "GET /bff/api/audit-logs":
      return json(200, { data: logs, meta: { page: { total: logs.length } } });
    case "GET /bff/api/audit-logs/a1":
      return json(200, { data: logs[0] });
    case "GET /bff/api/users":
      return json(200, { data: [actor], meta: { page: { total: 1 } } });
    default:
      return json(404, { errors: [{ status: "404", code: "resource.not_found", title: "x" }] });
  }
}

function setup(path: string) {
  const i18nProvider = createI18nProvider();
  const fetch = vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(respond(new URL(String(input), "http://admin.test"), init ?? {})),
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
  const urls = () => fetch.mock.calls.map(([input]) => String(input));
  return { t: i18nProvider.translate, urls, user: userEvent.setup() };
}

it("toIsoDateTime은 빈 값을 null로, 지역 시각을 시간대가 붙은 ISO로 바꾼다", () => {
  expect(toIsoDateTime("")).toBeNull();
  expect(toIsoDateTime("2026-11-01T09:00")).toBe(new Date("2026-11-01T09:00").toISOString());
  expect(toIsoDateTime("2026-11-01T09:00")).toMatch(/Z$/);
});

it("감사 로그 기간 필터는 시간대가 붙은 ISO로 보낸다", async () => {
  const displayed = encodeURIComponent(JSON.stringify({ createdFrom: true }));
  const { t, urls, user } = setup(`/audit-logs?displayedFilters=${displayed}`);
  await screen.findAllByText(t("resources.audit-logs.action.user.deactivated"));
  const label = t("resources.audit-logs.fields.createdFrom");
  // 날짜 칸은 달력 대화상자를 여는 combobox, 시간 칸은 textbox다(Astryx DateTimeInput).
  const date = await screen.findByRole("combobox", { name: label });
  await user.type(date, "2026-11-01");
  const time = screen.getByRole("textbox", { name: `${label} 시간` });
  // 날짜를 고르면 시간 칸이 지금 시각으로 채워지므로 비우고 쓴다.
  await user.clear(time);
  await user.type(time, "09:00");
  await user.tab();

  const expected = new Date("2026-11-01T09:00").toISOString();
  await waitFor(() =>
    expect(
      urls().some((url) => url.includes(`filter%5BcreatedFrom%5D=${encodeURIComponent(expected)}`)),
    ).toBe(true),
  );
  const sent = urls().find((url) => url.includes("filter%5BcreatedFrom%5D="))!;
  expect(new URL(sent, "http://admin.test").searchParams.get("filter[createdFrom]")).toMatch(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
  );
});

it("대상이 있으면 대상 상세 링크, 없으면 빈 문구를 보인다", async () => {
  const { t } = setup("/audit-logs");
  const rows = await screen.findAllByRole("row");
  const withTarget = rows.find((row) => within(row).queryByRole("link", { name: /u9/ }));
  expect(within(withTarget!).getByRole("link", { name: /u9/ }).getAttribute("href")).toBe(
    "/users/u9/show",
  );
  expect(await screen.findAllByText("행위자")).not.toHaveLength(0);
  const empty = rows.find((row) => row !== withTarget && within(row).queryByText("203.0.113.7"));
  expect(within(empty!).getByText(t("resources.audit-logs.noTarget"))).toBeTruthy();
});

it("상세는 metadata를 JSON으로 보인다", async () => {
  setup("/audit-logs/a1/show");
  const main = await screen.findByRole("main");
  // CodeBlock은 토큰마다 요소를 나눠 그린다.
  await waitFor(() => expect(main.textContent).toContain('"reason": "test"'));
});
