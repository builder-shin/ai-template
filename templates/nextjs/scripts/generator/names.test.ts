import { describe, expect, it } from "vitest";
import { namesFor, rename, type GeneratorStyle } from "./names";

// 두 앱 style.ts와 같은 값이다. 공유 시험은 앱 파일을 가져오지 않는다.
const web: GeneratorStyle = {
  tag: "gen:feature",
  quoted: "camel",
  reserved: [],
  defaultFilename: "feature.tsx",
};
const admin: GeneratorStyle = {
  tag: "gen:resource",
  quoted: "kebab",
  reserved: ["admin", "bff", "login"],
  defaultFilename: "resource.tsx",
};

describe.each([
  ["web", web],
  ["admin", admin],
])("%s 형식", (_, style) => {
  it("식별자의 단수·복수와 camel·Pascal·snake·대문자 표기를 바꾼다", () => {
    const names = namesFor("blog-posts", style);
    expect(
      rename(
        "POSTS POST Posts Post posts post getPosts getPost myPosts post_id posts_cache",
        names,
        style,
        "identifier",
      ),
    ).toBe(
      "BLOG_POSTS BLOG_POST BlogPosts BlogPost blogPosts blogPost getBlogPosts getBlogPost myBlogPosts blog_post_id blog_posts_cache",
    );
    expect(rename("postscript Postscript POSTSCRIPT", names, style, "identifier")).toBe(
      "postscript Postscript POSTSCRIPT",
    );
  });

  it("문자열의 경로는 kebab, 밑줄 표기는 snake이며 HTTP POST는 보존한다", () => {
    const names = namesFor("blog-posts", style);
    expect(rename("/posts /my-posts post-title posts_cache post_id POST", names, style)).toBe(
      "/blog-posts /my-blog-posts blog-post-title blog_posts_cache blog_post_id POST",
    );
    expect(rename("resources.posts.status.draft", names, style)).toBe(
      "resources.blog-posts.status.draft",
    );
  });

  it("이름에 post가 들어 있어도 한 번만 바꾸고 불규칙 단수형을 지정할 수 있다", () => {
    expect(rename("getPosts Post", namesFor("blog-posts", style), style, "identifier")).toBe(
      "getBlogPosts BlogPost",
    );
    expect(namesFor("people", style, "person")).toMatchObject({
      kebab: "people",
      one: "person",
      pascalOne: "Person",
    });
    expect(namesFor("categories", style)).toMatchObject({ one: "category" });
    expect(namesFor("sessions", style, "session")).toMatchObject({ pascalOne: "Session" });
    expect(() => namesFor("people", style)).toThrow(/복수형/);
    expect(() => namesFor("posts", style, "../escape")).toThrow(/단수형/);
  });

  it.each(["classes", "returns", "defaults", "functions", "imports", "news"])(
    "(%s)의 단수형이 JavaScript 예약어면 코드 생성 전에 거절한다",
    (name) => expect(() => namesFor(name, style)).toThrow(/예약어/),
  );
});

it("admin 형식은 admin·bff·login을 거절하고 web 형식은 허용한다", () => {
  for (const name of ["admins", "bffs", "logins"]) {
    expect(() => namesFor(name, admin)).toThrow(
      "이름의 단수형·복수형에는 JavaScript 예약어와 admin·bff·login 예약어를 쓰지 않는다.",
    );
    expect(namesFor(name, web).kebab).toBe(name);
  }
  expect(() => namesFor("classes", web)).toThrow(
    "이름의 단수형·복수형에는 JavaScript 예약어를 쓰지 않는다.",
  );
});

it('따옴표 문자열 "posts"는 web에서 camel, admin에서 kebab이다', () => {
  const names = (style: GeneratorStyle) => namesFor("blog-posts", style);
  expect(rename('"posts"', names(web), web)).toBe('"blogPosts"');
  expect(rename("'post'", names(web), web)).toBe("'blogPost'");
  expect(rename("posts", names(web), web)).toBe("blogPosts");
  expect(rename('"posts"', names(admin), admin)).toBe('"blog-posts"');
  expect(rename("posts", names(admin), admin)).toBe("blog-posts");
});
