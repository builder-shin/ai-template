// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { Resource, type DataProvider } from "@/admin";
import { createI18nProvider, renderAdminApp } from "../../../scripts/test/admin-render";
import { PostList } from "./PostList";

afterEach(cleanup);

const post = { id: "p1", title: "첫 글", status: "draft", authorId: "u1", createdAt: "2026-12-01" };

function setup(canReadUsers: boolean) {
  const getMany = vi.fn(async () => ({ data: [{ id: "u1", name: "관리자" }] }));
  const dataProvider = {
    getList: async () => ({ data: [post], total: 1 }),
    getMany,
  } as unknown as DataProvider;
  const authProvider = {
    login: async () => undefined,
    logout: async () => undefined,
    checkAuth: async () => undefined,
    checkError: async () => undefined,
    canAccess: async ({ resource }: { resource?: string }) => canReadUsers || resource !== "users",
  };
  const i18nProvider = createI18nProvider();
  renderAdminApp(
    [
      <Resource key="posts" name="posts" list={PostList} />,
      <Resource key="users" name="users" recordRepresentation="name" />,
    ],
    { dataProvider, authProvider, i18nProvider, path: "/posts" },
  );
  return { getMany, author: i18nProvider.translate("resources.posts.fields.authorId") };
}

it("hides the author column without users access instead of showing an error", async () => {
  const { getMany, author } = setup(false);
  expect(await screen.findByText("첫 글")).toBeTruthy();
  expect(screen.queryByRole("columnheader", { name: author })).toBeNull();
  expect(getMany).not.toHaveBeenCalled();
});

it("shows the author column with users access", async () => {
  const { author } = setup(true);
  expect(await screen.findByText("관리자")).toBeTruthy();
  expect(screen.getByRole("columnheader", { name: author })).toBeTruthy();
});
