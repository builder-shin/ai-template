import type { ResourceProps } from "@/admin";
import { PostCreate } from "./PostCreate";
import { PostEdit } from "./PostEdit";
import { PostList } from "./PostList";
import { PostShow } from "./PostShow";

export { postsDeclaration } from "./resource";

// gen:resource: 고칠 곳 — 계약에 없는 화면을 빼고 recordRepresentation을 고른다
export const posts: ResourceProps = {
  name: "posts",
  list: PostList,
  show: PostShow,
  edit: PostEdit,
  create: PostCreate,
  recordRepresentation: "title",
};
