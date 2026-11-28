import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import {
  CloseNotificationContext,
  undoableEventEmitter,
  useNotificationContext,
  useTakeUndoableMutation,
  useTranslate,
  type NotificationType,
} from "ra-core";
import { useEffect, useRef, useState } from "react";
import { defaultAutoHideDuration } from "./keys";

export interface NotificationProps {
  className?: string;
  type?: NotificationType;
  autoHideDuration?: number | null;
  multiLine?: boolean;
}

/** ra-core 알림 큐를 한 번에 하나씩 Astryx 토스트로 보인다(ra-ui-materialui 5.15.7과 같은 동작). */
export function Notification({
  type = "info",
  autoHideDuration = defaultAutoHideDuration,
}: NotificationProps) {
  const { notifications, takeNotification } = useNotificationContext();
  const takeMutation = useTakeUndoableMutation();
  const translate = useTranslate();
  const showToast = useToast();
  // 알림이 떠 있는지. 화면에 그리는 값이 아니라서 ref에 둔다.
  const isShowing = useRef(false);
  // takeMutation은 큐가 바뀔 때마다 새로 만들어진다. 토스트 콜백은 늘 최신 것을 쓴다.
  const takeMutationRef = useRef(takeMutation);
  useEffect(() => {
    takeMutationRef.current = takeMutation;
  });
  // 토스트가 사라지면 다음 알림을 꺼내도록 다시 그린다.
  const [hiddenCount, setHiddenCount] = useState(0);

  useEffect(() => {
    if (isShowing.current || !notifications.length) return;
    const notification = takeNotification();
    if (!notification) return;
    isShowing.current = true;
    const { message, type: messageType = type, notificationOptions = {} } = notification;
    const { autoHideDuration: durationFromMessage, messageArgs, undoable } = notificationOptions;
    // 0과 null도 값이므로 undefined일 때만 기본값을 쓴다.
    const duration =
      durationFromMessage === undefined ? autoHideDuration : (durationFromMessage ?? null);
    // 되돌릴 수 있는 알림은 실행 취소나 사라질 때 중 한 번만 자기 변경을 꺼낸다.
    // Astryx는 사라지기 시작할 때 onHide를 부르고 그동안 버튼이 남아 있으므로 알림마다 따로 둔다.
    let isMutationTaken = false;
    const take = (isUndo: boolean) => {
      if (isMutationTaken) return;
      isMutationTaken = true;
      const mutation = takeMutationRef.current();
      if (mutation) mutation({ isUndo });
      else undoableEventEmitter.emit("end", { isUndo });
    };
    const beforeunload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
      return "";
    };
    if (undoable) window.addEventListener("beforeunload", beforeunload);
    const dismiss = showToast({
      // react-admin처럼 알림 안의 useCloseNotification이 이 토스트를 닫는다.
      body: (
        <CloseNotificationContext.Provider value={() => dismiss()}>
          {typeof message === "string" ? translate(message, messageArgs) : message}
        </CloseNotificationContext.Provider>
      ),
      type: messageType === "error" ? "error" : "info",
      isAutoHide: duration != null,
      ...(duration != null ? { autoHideDuration: duration } : {}),
      ...(undoable
        ? {
            endContent: (
              <Button
                label={translate("ra.action.undo")}
                variant="ghost"
                onClick={() => {
                  take(true);
                  dismiss();
                }}
              />
            ),
          }
        : {}),
      // react-admin의 handleExited 자리다.
      onHide: () => {
        window.removeEventListener("beforeunload", beforeunload);
        if (undoable) take(false);
        isShowing.current = false;
        setHiddenCount((count) => count + 1);
      },
    });
  }, [notifications, hiddenCount, takeNotification, autoHideDuration, showToast, translate, type]);

  return null;
}
