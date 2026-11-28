// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Resource } from "@/admin";
import { createDataProvider } from "@/providers/data";
import { createI18nProvider, renderAdminApp, toastTexts } from "../../../scripts/test/admin-render";
import { declarations, resources } from "..";

beforeEach(() => {
  URL.createObjectURL = vi.fn((file: Blob) => `blob:${(file as File).name}`);
  URL.revokeObjectURL = vi.fn();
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
const storage = "http://storage.test/_storage/k1?signature=s";

function respond(url: URL, init: RequestInit): Response {
  const route = `${init.method ?? "GET"} ${url.origin === "http://admin.test" ? url.pathname : url.href}`;
  switch (route) {
    case "GET /bff/api/posts/p1":
      return json(200, {
        data: {
          type: "posts",
          id: "p1",
          attributes: { title: "원래 제목", body: "본문", status: "draft" },
          relationships: { coverImage: { data: { type: "files", id: "f0" } } },
        },
      });
    case "GET /bff/api/files/f0":
      return json(200, {
        data: {
          type: "files",
          id: "f0",
          attributes: { filename: "old.png" },
          meta: { downloadUrl: "http://storage.test/_storage/old" },
        },
      });
    case "POST /bff/api/files":
      return json(201, {
        data: {
          type: "files",
          id: "f1",
          attributes: { filename: "new.png" },
          meta: { upload: { url: storage, method: "PUT", headers: {}, expiresAt: "" } },
        },
      });
    case `PUT ${storage}`:
      // presigned URL 만료
      return new Response("<Error/>", { status: 403 });
    default:
      return json(200, { data: [], meta: { page: { total: 0 } } });
  }
}

it("수정 저장에서 업로드가 실패하면 폼 값과 고른 파일이 남고 객체 id로 참조하지 않는다", async () => {
  // ra-core useDataProvider는 개발 모드에서 거절된 요청을 console.error로 남긴다.
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const i18nProvider = createI18nProvider();
  const fetch = vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(respond(new URL(String(input), "http://admin.test"), init ?? {})),
  );
  const dataProvider = createDataProvider({
    declarations,
    translate: i18nProvider.translate,
    locale: () => "ko",
    fetch: fetch as typeof globalThis.fetch,
  });
  const { container } = renderAdminApp(
    resources.map((resource) => <Resource key={resource.name} {...resource} />),
    { dataProvider, i18nProvider, path: "/posts/p1" },
  );
  const t = i18nProvider.translate;
  const user = userEvent.setup();

  // 필수 입력의 접근 이름은 라벨 뒤에 필수 표시가 붙는다.
  const titleName = new RegExp(`^${t("resources.posts.fields.title")}`);
  const title = await screen.findByRole("textbox", { name: titleName });
  await waitFor(() => expect((title as HTMLInputElement).value).toBe("원래 제목"));
  expect(await screen.findByRole("img", { name: "old.png" })).toBeTruthy();
  await user.clear(title);
  await user.type(title, "고친 제목");
  const picker = container.querySelector<HTMLInputElement>(
    ".ra-input-coverImageId input[type=file]",
  )!;
  await user.upload(picker, new File(["png"], "new.png", { type: "image/png" }));
  expect(await screen.findByRole("img", { name: "new.png" })).toBeTruthy();

  await user.click(screen.getByRole("button", { name: t("ra.action.save") }));

  await waitFor(() =>
    expect(toastTexts(t("ra.notification.http_error")).length).toBeGreaterThan(0),
  );
  expect(screen.getByRole("textbox", { name: titleName })).toHaveProperty("value", "고친 제목");
  expect(screen.getByRole("img", { name: "new.png" })).toBeTruthy();
  const urls = fetch.mock.calls.map(([input, init]) => `${init?.method} ${String(input)}`);
  expect(urls).not.toContain("PATCH /bff/api/posts/p1");
  expect(urls.filter((url) => /object|%5B/i.test(url))).toEqual([]);
  expect(error).toHaveBeenCalledWith(expect.objectContaining({ status: 0 }));
  error.mockRestore();
});
