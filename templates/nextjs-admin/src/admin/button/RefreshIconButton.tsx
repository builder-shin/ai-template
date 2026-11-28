import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { useRefresh, useTranslate } from "ra-core";
import type { MouseEvent, ReactNode } from "react";

export interface RefreshIconButtonProps {
  className?: string;
  icon?: ReactNode;
  label?: string;
  onClick?: (event: MouseEvent) => void;
}

/** 아이콘만 있는 새로고침 버튼. 번역이 없으면 "Refresh"다(react-admin과 같다). */
export function RefreshIconButton({
  className,
  icon = <Icon icon="ra:refresh" />,
  label = "ra.action.refresh",
  onClick,
}: RefreshIconButtonProps) {
  const refresh = useRefresh();
  const translate = useTranslate();
  // IconButtonWithTooltip은 label을 다시 번역하므로 Astryx IconButton을 바로 쓴다(번역 한 번).
  const translated = translate(label, { _: "Refresh" });
  return (
    <IconButton
      className={className}
      icon={icon}
      label={translated}
      tooltip={translated}
      variant="ghost"
      onClick={(event) => {
        event.preventDefault();
        refresh();
        onClick?.(event);
      }}
    />
  );
}
