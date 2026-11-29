// @vitest-environment jsdom
// 추측기의 react-admin 5.15.7 문서 첫 Usage 예제다(D4). dataProvider는 메모리 목으로 바꿨다.
import { afterEach, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { memoryDataProvider, renderAdminApp } from "../../../scripts/test/admin-render";
import { EditGuesser, ListGuesser, Resource, ShowGuesser } from "..";

afterEach(cleanup);

const dataProvider = () =>
  memoryDataProvider({
    comments: [{ id: 1, body: "Nice post" }],
    posts: [{ id: 1, title: "Hello" }],
    users: [{ id: 1, name: "Ann", email: "ann@example.com" }],
  });

it("ListGuesser 문서 예제: comments 목록을 추측한 DataTable로 그린다", async () => {
  renderAdminApp(<Resource name="comments" list={ListGuesser} />, {
    dataProvider: dataProvider(),
    path: "/comments",
  });

  expect(await screen.findByText("Nice post")).toBeTruthy();
  expect(screen.getByRole("columnheader", { name: "Body" })).toBeTruthy();
});

it("ShowGuesser 문서 예제: posts 상세를 추측한 필드로 그린다", async () => {
  renderAdminApp(<Resource name="posts" show={ShowGuesser} />, {
    dataProvider: dataProvider(),
    path: "/posts/1/show",
  });

  expect(await screen.findByText("Hello")).toBeTruthy();
  expect(screen.getByText("제목")).toBeTruthy();
});

it("EditGuesser 문서 예제: users 편집을 추측한 입력으로 그린다", async () => {
  renderAdminApp(<Resource name="users" edit={EditGuesser} />, {
    dataProvider: dataProvider(),
    path: "/users/1",
  });

  const email = await screen.findByRole("textbox", { name: "이메일" });
  expect((email as HTMLInputElement).value).toBe("ann@example.com");
  expect((screen.getByRole("textbox", { name: "이름" }) as HTMLInputElement).value).toBe("Ann");
});
