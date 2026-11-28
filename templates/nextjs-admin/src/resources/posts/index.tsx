import type { ResourceProps } from "@/admin";
import { PostCreate } from "./PostCreate";
import { PostEdit } from "./PostEdit";
import { PostList } from "./PostList";
import { PostShow } from "./PostShow";

export { postsDeclaration } from "./resource";

export const posts: ResourceProps = {
  name: "posts",
  list: PostList,
  show: PostShow,
  edit: PostEdit,
  create: PostCreate,
  recordRepresentation: "title",
};
