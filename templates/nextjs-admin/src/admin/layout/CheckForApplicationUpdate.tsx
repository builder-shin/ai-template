import {
  useCheckForApplicationUpdate,
  useNotify,
  type UseCheckForApplicationUpdateOptions,
} from "ra-core";
import type { ReactNode } from "react";
import { ApplicationUpdatedNotification } from "./ApplicationUpdatedNotification";

export interface CheckForApplicationUpdateProps extends Omit<
  UseCheckForApplicationUpdateOptions,
  "onNewVersionAvailable"
> {
  onNewVersionAvailable?: UseCheckForApplicationUpdateOptions["onNewVersionAvailable"];
  notification?: ReactNode;
}

const defaultNotification = <ApplicationUpdatedNotification />;

/** 앱 코드(기본은 현재 페이지 HTML)가 바뀌면 다시 불러오라는 알림을 띄운다. */
export function CheckForApplicationUpdate({
  notification = defaultNotification,
  ...rest
}: CheckForApplicationUpdateProps) {
  const notify = useNotify();
  const onNewVersionAvailable = () =>
    notify(notification, { type: "info", autoHideDuration: null });
  useCheckForApplicationUpdate({ onNewVersionAvailable, ...rest });
  return null;
}
