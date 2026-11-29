import { Banner } from "@astryxdesign/core/Banner";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useGetResourceLabel, useResourceContext, useResourceTranslation } from "ra-core";
import type { ReactNode } from "react";

export interface OfflineProps {
  className?: string;
  icon?: ReactNode;
  message?: string;
  resource?: string;
  variant?: "standard" | "inline";
}

/** 연결이 없어 데이터를 받지 못했을 때의 경고. inline은 입력·필드 안의 한 줄이다. */
export function Offline(props: OfflineProps) {
  const { className, icon, message: messageProp, variant = "standard" } = props;
  const resource = useResourceContext(props);
  const getResourceLabel = useGetResourceLabel();
  const message = useResourceTranslation({
    baseI18nKey: "ra.notification.offline",
    ...(resource ? { resourceI18nKey: `resources.${resource}.notification.offline` } : {}),
    ...(messageProp ? { userText: messageProp } : {}),
    options: {
      name: resource ? getResourceLabel(resource, 0) : undefined,
      _: "No connectivity. Could not fetch data.",
    },
  });
  if (variant === "inline")
    return (
      // 필드 안(Text의 span 등)에 들어가므로 phrasing 요소로 그린다.
      <HStack as="span" gap={1} vAlign="center" className={className ?? ""}>
        <Icon icon="warning" color="warning" size="sm" />
        <Text type="supporting">{message}</Text>
      </HStack>
    );
  return (
    <Banner className={className} status="warning" title={message} {...(icon ? { icon } : {})} />
  );
}
