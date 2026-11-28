import { Icon } from "@astryxdesign/core/Icon";
import { useRefresh, useTranslate } from "ra-core";
import type { MouseEvent, ReactNode } from "react";
import { IconButtonWithTooltip } from "./IconButtonWithTooltip";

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
  return (
    <IconButtonWithTooltip
      className={className}
      label={translate(label, { _: "Refresh" })}
      onClick={(event) => {
        event.preventDefault();
        refresh();
        onClick?.(event);
      }}
    >
      {icon}
    </IconButtonWithTooltip>
  );
}
