import type { StatusChoice } from "@/admin";
import { defineResource } from "@/providers/resource";

export const filesDeclaration = defineResource({
  name: "files",
  sort: ["createdAt", "filename", "size"],
  // 계약 filter[id]는 files:read가 필요하다. 글 커버의 getMany가 /files/{id}(참조 리소스 독자에게 열림)를
  // 병렬로 부르도록 id 필터를 두지 않는다(G4).
  filters: { q: "q", status: "status", ownerId: "owner" },
  relationships: { owner: { type: "users" } },
  // 업로드는 dataProvider가 리소스 저장 전에 POST·PATCH /files로 따로 한다(D8).
  writable: [],
  access: { list: ["files:read"], show: ["files:read"] },
});

export const statusChoices = [
  { id: "pending", name: "resources.files.status.pending", color: "yellow" },
  { id: "ready", name: "resources.files.status.ready", color: "green" },
] satisfies StatusChoice[];
