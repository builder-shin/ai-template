import type { StatusChoice } from "@/admin";

export const statusChoices = [
  { id: "active", name: "resources.users.status.active", color: "green" },
  { id: "deactivated", name: "resources.users.status.deactivated", color: "yellow" },
  { id: "deleted", name: "resources.users.status.deleted", color: "red" },
] satisfies StatusChoice[];

/**
 * 관리자는 활성·비활성만 바꾼다. 탈퇴는 삭제 버튼(DELETE)이 한다.
 * 탈퇴한 사용자의 편집 화면이 빈 값이 되지 않도록 탈퇴는 고를 수 없는 선택지로 남긴다.
 */
export const editableStatusChoices = statusChoices.map((choice) =>
  choice.id === "deleted" ? { ...choice, disabled: true } : choice,
);

export const localeChoices = [
  { id: "ko", name: "locale.ko" },
  { id: "en", name: "locale.en" },
];
