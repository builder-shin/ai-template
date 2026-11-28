import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useTranslate } from "ra-core";

export interface ApplicationUpdatedNotificationProps {
  className?: string;
  notificationText?: string;
  updateText?: string;
}

/** 새 버전 알림 본문과 페이지를 다시 불러오는 버튼. */
export function ApplicationUpdatedNotification({
  className,
  notificationText = "ra.notification.application_update_available",
  updateText = "ra.action.update_application",
}: ApplicationUpdatedNotificationProps) {
  const translate = useTranslate();
  return (
    <HStack gap={2} vAlign="center" className={className ?? ""}>
      <Text>{translate(notificationText, { _: notificationText })}</Text>
      <Button
        label={translate(updateText, { _: updateText })}
        variant="ghost"
        onClick={() => window.location.reload()}
      />
    </HStack>
  );
}
