// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import type { Exporter } from "@/admin";
import { exporter as auditLogExporter } from "./audit-logs/AuditLogList";
import { exporter as fileExporter } from "./files/FileList";

afterEach(() => vi.restoreAllMocks());

async function exportCsv(exporter: Exporter, records: Record<string, unknown>[]) {
  let blob: Blob | undefined;
  vi.spyOn(URL, "createObjectURL").mockImplementation((value) => {
    blob = value as Blob;
    return "blob:export";
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  void exporter(records as never, vi.fn(), {} as never, "test");
  await vi.waitFor(() => expect(blob).toBeDefined());
  return blob!.text();
}

it("files 내보내기는 서명 URL이 든 meta를 싣지 않는다", async () => {
  const csv = await exportCsv(fileExporter, [
    {
      id: "f1",
      filename: "a.png",
      status: "ready",
      meta: { downloadUrl: "https://storage.test/a.png?X-Amz-Signature=secret" },
    },
  ]);
  expect(csv).toContain("a.png");
  expect(csv).not.toContain("X-Amz-Signature");
  expect(csv).not.toContain("meta");
});

it("audit-logs 내보내기는 metadata를 싣지 않고 목록 열(ipAddress 포함)은 싣는다", async () => {
  const csv = await exportCsv(auditLogExporter, [
    {
      id: "a1",
      action: "user.deactivated",
      metadata: { reason: "secret-reason" },
      ipAddress: "203.0.113.7",
    },
  ]);
  expect(csv).toContain("user.deactivated");
  expect(csv).toContain("203.0.113.7");
  expect(csv).not.toContain("secret-reason");
  expect(csv).not.toContain("metadata");
});
