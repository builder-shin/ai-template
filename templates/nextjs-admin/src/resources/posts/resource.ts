import { defineResource } from "@/providers/resource";

export const postsDeclaration = defineResource({
  name: "posts",
  sort: ["createdAt", "publishedAt", "title"],
  filters: { q: "q", status: "status", authorId: "author", id: "id" },
  relationships: { author: { type: "users" }, coverImage: { type: "files" } },
  writable: ["title", "body", "status", "coverImageId"],
  access: {
    list: [],
    show: [],
    export: [],
    create: ["posts:create"],
    edit: ["posts:manage"],
    delete: ["posts:manage"],
  },
});
