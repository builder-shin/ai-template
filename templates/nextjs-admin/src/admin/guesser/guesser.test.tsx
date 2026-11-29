// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { memoryDataProvider, renderAdminApp } from "../../../scripts/test/admin-render";
import * as admin from "..";
import { EditGuesser, ListGuesser, Resource, ShowGuesser } from "..";
import { singularize } from "./guessedCode";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const db = () => ({
  books: [
    {
      id: 1,
      title: "Hello",
      writerId: 1,
      is_published: true,
      views: 12,
      published_at: "2026-01-02T00:00:00Z",
    },
    {
      id: 2,
      title: "World",
      writerId: 2,
      is_published: false,
      views: 34,
      published_at: "2026-02-03T00:00:00Z",
    },
  ],
  writers: [
    { id: 1, name: "Ann" },
    { id: 2, name: "Bob" },
  ],
});

function renderPosts(path: string) {
  return renderAdminApp(
    <>
      <Resource name="books" list={ListGuesser} show={ShowGuesser} edit={EditGuesser} />
      <Resource name="writers" recordRepresentation="name" />
    </>,
    { dataProvider: memoryDataProvider(db()), path },
  );
}

const guessedLogs = (spy: { mock: { calls: unknown[][] } }, view: string) =>
  spy.mock.calls
    .map(([message]) => String(message))
    .filter((message) => message.startsWith(`Guessed ${view}:`));

it("ListGuesser는 레코드 키로 열을 만들고 *Id 키는 ReferenceField로 그린다", async () => {
  renderPosts("/books");

  expect(await screen.findByText("Hello")).toBeTruthy();
  const headers = screen.getAllByRole("columnheader").map((cell) => cell.textContent);
  expect(headers).toEqual(expect.arrayContaining(["Id", "Title", "Writer", "Views"]));
  // writerId는 writers를 가리키는 ReferenceField라 레코드 표현(name)을 보인다. writers는 편집 화면이 없어 링크가 아니다.
  expect(await screen.findByText("Ann")).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Ann" })).toBeNull();
  expect(screen.getByText("34")).toBeTruthy();
});

it("ShowGuesser·EditGuesser는 날짜·불리언·숫자를 맞는 필드·입력으로 그린다", async () => {
  renderPosts("/books/1/show");

  expect(await screen.findByText("Hello")).toBeTruthy();
  expect(
    screen.getByText(new Date("2026-01-02T00:00:00Z").toLocaleDateString("ko-KR")),
  ).toBeTruthy();
  expect(screen.getByRole("img", { name: "예" })).toBeTruthy();
  expect(screen.getByText("12")).toBeTruthy();
  expect(await screen.findByText("Ann")).toBeTruthy();
  cleanup();

  renderPosts("/books/1");
  const title = await screen.findByRole("textbox", { name: "Title" });
  expect((title as HTMLInputElement).value).toBe("Hello");
  expect((screen.getByRole("spinbutton", { name: "Views" }) as HTMLInputElement).value).toBe("12");
  expect((screen.getByRole("switch", { name: "Is published" }) as HTMLInputElement).checked).toBe(
    true,
  );
  expect((screen.getByLabelText("Published at") as HTMLInputElement).value).toBe("2026년 1월 2일");
});

it("development에서 추측한 코드를 @/admin import로 한 번 출력한다", async () => {
  vi.stubEnv("NODE_ENV", "development");
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  renderPosts("/books");
  const user = userEvent.setup();

  expect(await screen.findByText("Hello")).toBeTruthy();
  await waitFor(() => expect(guessedLogs(log, "List")).toHaveLength(1));
  const [code] = guessedLogs(log, "List");
  expect(code).toContain(
    'import { BooleanField, DataTable, DateField, List, ReferenceField } from "@/admin";',
  );
  expect(code).toContain("export const BookList = () => (");
  expect(code).toContain('<ReferenceField source="writerId" reference="writers" />');
  expect(code).toContain('<DataTable.NumberCol source="views" />');
  // 정렬을 바꿔 다시 받아도 다시 출력하지 않는다.
  await user.click(within(screen.getAllByRole("columnheader")[1]!).getByRole("button"));
  await waitFor(() => expect(screen.getAllByRole("row")[1]!.textContent).toContain("World"));
  expect(guessedLogs(log, "List")).toHaveLength(1);
  cleanup();

  renderPosts("/books/1/show");
  await waitFor(() => expect(guessedLogs(log, "Show")).toHaveLength(1));
  expect(guessedLogs(log, "Show")[0]).toContain(
    'import { BooleanField, DateField, NumberField, ReferenceField, Show, SimpleShowLayout, TextField } from "@/admin";',
  );
  cleanup();

  renderPosts("/books/1");
  await waitFor(() => expect(guessedLogs(log, "Edit")).toHaveLength(1));
  const [edit] = guessedLogs(log, "Edit");
  expect(edit).toContain("export const BookEdit = () => (");
  // 출력한 import 이름은 모두 @/admin이 낸다.
  const names = /import \{ (.+) \} from "@\/admin";/.exec(edit!)![1]!.split(", ");
  expect(names).toContain("ReferenceInput");
  for (const name of names) expect((admin as Record<string, unknown>)[name], name).toBeDefined();
});

it("enableLog가 없으면 development가 아닐 때 출력하지 않는다", async () => {
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  renderPosts("/books");

  expect(await screen.findByText("Hello")).toBeTruthy();
  expect(guessedLogs(log, "List")).toHaveLength(0);
});

it("ListGuesser는 데이터가 없으면 ra.guesser.empty 화면을 보인다", async () => {
  renderAdminApp(<Resource name="books" list={ListGuesser} />, {
    dataProvider: memoryDataProvider({ books: [] }),
    path: "/books",
  });

  // react-admin처럼 h4 제목이다.
  expect(
    await screen.findByRole("heading", { level: 4, name: "표시할 데이터가 없습니다" }),
  ).toBeTruthy();
  expect(screen.getByText("dataProvider를 확인하세요")).toBeTruthy();
});

it("출력 이름의 단수형은 inflection 규칙 순서를 따른다", () => {
  const cases = {
    purchases: "purchase",
    houses: "house",
    cases: "case",
    courses: "course",
    responses: "response",
    licenses: "license",
    releases: "release",
    expenses: "expense",
    databases: "database",
    phases: "phase",
    uses: "use",
    sizes: "size",
    statuses: "status",
    buses: "bus",
    aliases: "alias",
    viruses: "virus",
    bonuses: "bonus",
    boxes: "box",
    addresses: "address",
    categories: "category",
    movies: "movie",
    posts: "post",
    users: "user",
    people: "people",
  };
  expect(Object.fromEntries(Object.keys(cases).map((word) => [word, singularize(word)]))).toEqual(
    cases,
  );
});
