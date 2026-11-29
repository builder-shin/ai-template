// @vitest-environment jsdom
import { expect, it } from "vitest";
import { memoryDataProvider } from "./admin-render";

it("memoryDataProvider는 사본을 돌려주고 id를 겹치지 않게 만들며 id를 문자열로도 비교한다", async () => {
  const db = {
    posts: [
      { id: 1, title: "a" },
      { id: 3, title: "b" },
    ],
  };
  const provider = memoryDataProvider(db);

  const { data: one } = await provider.getOne("posts", { id: "1" });
  one.title = "changed";
  expect(db.posts[0]!.title).toBe("a");

  const { data: created } = await provider.create("posts", { data: { title: "c" } });
  expect(created.id).toBe(4);

  await provider.deleteMany("posts", { ids: ["1", "4"] });
  expect(db.posts.map((post) => post.id)).toEqual([3]);
});

it("memoryDataProvider는 빈 값을 앞에 두고 일관되게 정렬한다", async () => {
  const rows = [
    { id: 1, views: 2 },
    { id: 2, views: null },
    { id: 3, views: 1 },
    { id: 4, views: 2 },
  ];
  const provider = memoryDataProvider({ posts: rows });
  const ids = async (order: "ASC" | "DESC") =>
    (
      await provider.getList("posts", {
        sort: { field: "views", order },
        pagination: { page: 1, perPage: 10 },
        filter: {},
      })
    ).data.map((post) => post.id);

  expect(await ids("ASC")).toEqual([2, 3, 1, 4]);
  expect(await ids("DESC")).toEqual([1, 4, 3, 2]);
});
