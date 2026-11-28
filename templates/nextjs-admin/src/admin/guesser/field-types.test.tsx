// @vitest-environment jsdom
// 형 대응의 배열·참조 배열·문자열 배열·email·url 부품을 추측기로 실제로 그린다.
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import {
  memoryDataProvider,
  renderAdmin,
  renderAdminApp,
} from "../../../scripts/test/admin-render";
import { Button, EditGuesser, ListGuesser, Resource, ShowGuesser } from "..";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const db = () => ({
  books: [
    {
      id: 1,
      title: "Dune",
      tagIds: [1, 2],
      keywords: ["sand", "spice"],
      backlinks: [{ label: "Wiki", hits: 3 }],
      email: "ann@example.com",
      url: "https://example.com/dune",
    },
  ],
  tags: [
    { id: 1, name: "Classic" },
    { id: 2, name: "Space" },
  ],
  magazines: [{ id: 1, issue: "Spring" }],
});

function renderBooks(path: string) {
  return renderAdminApp(
    <>
      <Resource name="books" list={ListGuesser} show={ShowGuesser} edit={EditGuesser} />
      <Resource name="tags" recordRepresentation="name" />
    </>,
    { dataProvider: memoryDataProvider(db()), path },
  );
}

it("ListGuesser는 배열·참조 배열·문자열 배열·email·url 열을 그린다", async () => {
  renderBooks("/books");

  expect(await screen.findByText("Dune")).toBeTruthy();
  // tagIds → ReferenceArrayField(기본 SingleFieldList), keywords → TextArrayField
  expect(await screen.findByText("Classic")).toBeTruthy();
  expect(screen.getByText("Space")).toBeTruthy();
  expect(screen.getByText("sand")).toBeTruthy();
  // backlinks → ArrayField > SingleFieldList > 첫 키(label)의 ChipField
  expect(screen.getByText("Wiki")).toBeTruthy();
  expect(screen.getByRole("link", { name: "ann@example.com" }).getAttribute("href")).toBe(
    "mailto:ann@example.com",
  );
  expect(screen.getByRole("link", { name: "https://example.com/dune" })).toBeTruthy();
});

it("ShowGuesser는 객체 배열을 ArrayField 안 DataTable로, 참조 배열·email·url을 필드로 그린다", async () => {
  renderBooks("/books/1/show");

  expect(await screen.findByText("Dune")).toBeTruthy();
  const table = screen.getByRole("table");
  expect(within(table).getByRole("columnheader", { name: "Label" })).toBeTruthy();
  expect(within(table).getByText("Wiki")).toBeTruthy();
  expect(within(table).getByText("3")).toBeTruthy();
  expect(await screen.findByText("Classic")).toBeTruthy();
  expect(screen.getByText("spice")).toBeTruthy();
  expect(screen.getByRole("link", { name: "ann@example.com" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "https://example.com/dune" })).toBeTruthy();
});

it("EditGuesser는 객체 배열을 ArrayInput 반복 입력으로, email·url을 TextInput으로 그린다", async () => {
  renderBooks("/books/1");

  const email = await screen.findByRole("textbox", { name: "Email" });
  expect((email as HTMLInputElement).value).toBe("ann@example.com");
  expect((screen.getByRole("textbox", { name: "Url" }) as HTMLInputElement).value).toBe(
    "https://example.com/dune",
  );
  // backlinks.0.label·backlinks.0.hits가 ArrayInput 안의 상대 source로 이어진다.
  expect((screen.getByRole("textbox", { name: "Label" }) as HTMLInputElement).value).toBe("Wiki");
  expect((screen.getByRole("spinbutton", { name: "Hits" }) as HTMLInputElement).value).toBe("3");
  // tagIds → ReferenceArrayInput, keywords → TextArrayInput
  expect(await screen.findByText("Classic")).toBeTruthy();
  expect(screen.getByText("sand")).toBeTruthy();
});

it("리소스가 바뀌면 다시 추측하고 다시 출력한다", async () => {
  vi.stubEnv("NODE_ENV", "development");
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  function Switcher() {
    const [resource, setResource] = useState("books");
    return (
      <>
        <Button label="switch" onClick={() => setResource("magazines")} />
        <ListGuesser resource={resource} />
      </>
    );
  }
  renderAdmin(<Switcher />, { dataProvider: memoryDataProvider(db()) });
  const guessed = () =>
    log.mock.calls.map(([message]) => String(message)).filter((m) => m.startsWith("Guessed"));

  expect(await screen.findByText("Dune")).toBeTruthy();
  await userEvent.setup().click(screen.getByRole("button", { name: "switch" }));

  expect(await screen.findByRole("columnheader", { name: "Issue" })).toBeTruthy();
  expect(screen.getByText("Spring")).toBeTruthy();
  expect(screen.queryByRole("columnheader", { name: "Title" })).toBeNull();
  await waitFor(() => expect(guessed()).toHaveLength(2));
  expect(guessed()[0]).toContain("export const BookList");
  expect(guessed()[1]).toContain("export const MagazineList");
  expect(guessed()[1]).toContain('<DataTable.Col source="issue" />');
});
