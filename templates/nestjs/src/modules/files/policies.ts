import type { Tx } from "../../core/db/unit-of-work.js";
import type { Principal } from "../../core/security/principal.js";
import type { FileRecord } from "./repository.js";
export type FileReadRule = (
  tx: Tx,
  viewer: Principal | undefined,
  fileIds: readonly string[],
) => Promise<ReadonlySet<string>>;
const rules = new Set<FileReadRule>();
export function registerFileReadRule(rule: FileReadRule): void {
  rules.add(rule);
}
export async function readableFileIds(
  tx: Tx,
  viewer: Principal | undefined,
  files: readonly FileRecord[],
): Promise<ReadonlySet<string>> {
  // files:read는 남의 파일도 읽되 detached(교체·탈퇴한 아바타 등)는 소유자·참조 규칙만 따른다. 쓰기는 service.visible이 막는다.
  const reader = viewer?.permissions.has("files:read") === true;
  const result = new Set(
    files
      .filter((file) => viewer?.userId === file.ownerId || (reader && file.detachedAt === null))
      .map((file) => file.id),
  );
  const remaining = files.filter((file) => !result.has(file.id)).map((file) => file.id);
  if (remaining.length)
    for (const rule of rules) {
      const allowed = await rule(tx, viewer, remaining);
      for (const id of remaining) if (allowed.has(id)) result.add(id);
    }
  return result;
}
