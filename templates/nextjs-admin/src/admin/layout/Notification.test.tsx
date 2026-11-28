// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { renderAdmin } from "../../../scripts/test/admin-render";
import { Notification, useAddUndoableMutation, useNotify } from "..";

// 토스트 영역은 jsdom이 열지 못하는 popover 안에 있어 숨은 요소까지 찾는다.
const undoButton = { name: "되돌리기", hidden: true };

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function Trigger({ mutation }: { mutation: (params: { isUndo: boolean }) => void }) {
  const notify = useNotify();
  const addMutation = useAddUndoableMutation();
  return (
    <button
      onClick={() => {
        addMutation(mutation);
        notify("ra.notification.deleted", { undoable: true, messageArgs: { smart_count: 1 } });
      }}
    >
      삭제
    </button>
  );
}

function setup() {
  const mutation = vi.fn();
  renderAdmin(
    <>
      <Trigger mutation={mutation} />
      <Notification />
    </>,
  );
  fireEvent.click(screen.getByRole("button", { name: "삭제" }));
  return mutation;
}

it("되돌릴 수 있는 알림에서 실행 취소를 누르면 변경을 isUndo:true로 한 번만 끝낸다", async () => {
  const mutation = setup();

  const undo = await screen.findByRole("button", undoButton);
  fireEvent.click(undo);
  fireEvent.click(undo);

  // Astryx는 토스트를 없앨 때 바로 onHide를 부르고, 행은 jsdom에 없는 transitionend 뒤에 지운다.
  await waitFor(() => expect(mutation).toHaveBeenCalled());
  expect(mutation).toHaveBeenCalledTimes(1);
  expect(mutation).toHaveBeenCalledWith({ isUndo: true });
});

it("알림이 사라지면 변경을 isUndo:false로 실행한다", async () => {
  vi.useFakeTimers();
  // jsdom 문서는 포커스가 없어 Astryx가 자동 숨김 타이머를 멈춘다.
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  const mutation = setup();
  await act(async () => {});
  expect(screen.getByText("1개 항목을 삭제했습니다")).toBeTruthy();

  await act(async () => {
    vi.advanceTimersByTime(3999);
  });
  expect(mutation).not.toHaveBeenCalled();
  await act(async () => {
    vi.advanceTimersByTime(1);
  });

  expect(mutation).toHaveBeenCalledTimes(1);
  expect(mutation).toHaveBeenCalledWith({ isUndo: false });
});

it("되돌릴 수 있는 알림이 떠 있으면 페이지를 떠날 때 묻는다", async () => {
  setup();
  await screen.findByRole("button", undoButton);

  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
});
