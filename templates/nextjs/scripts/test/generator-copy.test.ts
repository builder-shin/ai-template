import { expect, it } from "vitest";
import { parseAllDocuments } from "yaml";
import { carveWorkspaceLock } from "./generator-copy";

it("조합 workspace의 잠금은 그 앱과 계약 importer만 남기고 앱을 루트로 옮긴다", () => {
  const lock = `---
lockfileVersion: '9.0'

---
lockfileVersion: '9.0'
importers:
  apps/admin:
    dependencies: {}
  apps/admin/x:
    dependencies: {}
  apps/web:
    dependencies: {}
  contract/mock:
    dependencies: {}
packages: {}
`;
  const carved = carveWorkspaceLock(lock, "apps/admin");
  const docs = parseAllDocuments(carved);
  expect(docs).toHaveLength(2);
  expect(carved.startsWith("---\n")).toBe(true);
  expect(carved).toMatch(/\n---\n/);
  expect(Object.keys(docs.at(-1)!.toJS().importers)).toEqual([".", "x", "contract/mock"]);
  expect(docs.at(-1)!.toJS().packages).toEqual({});
});
