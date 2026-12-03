import type { StatusChoice } from "@/admin";

// gen:resource: 고칠 곳 — 계약의 enum 값과 resources.<이름> 문구, 목록 StatusField의 color로 바꾼다
export const statusChoices = [
  { id: "draft", name: "resources.posts.status.draft", color: "gray" },
  { id: "published", name: "resources.posts.status.published", color: "green" },
] satisfies StatusChoice[];
