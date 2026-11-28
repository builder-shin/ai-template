// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Resource } from "@/admin";
import { memoryDataProvider, renderAdminApp } from "../../scripts/test/admin-render";
import { resources } from ".";

beforeEach(() => {
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const db = () =>
  memoryDataProvider({
    users: [],
    files: [
      {
        id: "f1",
        filename: "a.png",
        status: "ready",
        meta: { downloadUrl: "https://storage.test/a.png?X-Amz-Signature=secret" },
      },
    ],
    "audit-logs": [
      {
        id: "a1",
        action: "user.deactivated",
        metadata: { reason: "secret-reason" },
        ipAddress: "203.0.113.7",
      },
    ],
  });

/** 목록 화면의 내보내기 버튼을 눌러 받은 CSV. List에 exporter를 연결하지 않으면 기본 내보내기가 모든 필드를 싣는다. */
async function exportCsv(path: string) {
  let blob: Blob | undefined;
  vi.spyOn(URL, "createObjectURL").mockImplementation((value) => {
    blob = value as Blob;
    return "blob:export";
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  renderAdminApp(
    resources.map((resource) => <Resource key={resource.name} {...resource} />),
    { dataProvider: db(), path },
  );
  await userEvent.click(await screen.findByRole("button", { name: "내보내기" }));
  await vi.waitFor(() => expect(blob).toBeDefined());
  return blob!.text();
}

it("files 목록 내보내기는 서명 URL이 든 meta를 싣지 않는다", async () => {
  const csv = await exportCsv("/files");
  expect(csv).toContain("a.png");
  expect(csv).not.toContain("X-Amz-Signature");
  expect(csv).not.toContain("meta");
});

it("audit-logs 목록 내보내기는 metadata를 싣지 않고 목록 열(ipAddress 포함)은 싣는다", async () => {
  const csv = await exportCsv("/audit-logs");
  expect(csv).toContain("user.deactivated");
  expect(csv).toContain("203.0.113.7");
  expect(csv).not.toContain("secret-reason");
  expect(csv).not.toContain("metadata");
});
