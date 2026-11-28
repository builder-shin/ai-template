export const statusChoices = [
  { id: "active", name: "resources.users.status.active" },
  { id: "deactivated", name: "resources.users.status.deactivated" },
  { id: "deleted", name: "resources.users.status.deleted" },
];

/** 관리자는 활성·비활성만 바꾼다. 탈퇴는 삭제 버튼(DELETE)이 한다. */
export const editableStatusChoices = statusChoices.filter((choice) => choice.id !== "deleted");

export const localeChoices = [
  { id: "ko", name: "locale.ko" },
  { id: "en", name: "locale.en" },
];
