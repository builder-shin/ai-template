import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { useTranslate } from "ra-core";
import { memo, type MouseEvent } from "react";

export interface ExpandRowButtonProps {
  className?: string;
  expanded: boolean;
  expandContentId?: string;
  onClick?: (event: MouseEvent) => void;
}

/** 펼친 상태면 닫기, 아니면 펼치기 이름의 아이콘 버튼. */
export const ExpandRowButton = memo(function ExpandRowButton({
  className,
  expanded,
  expandContentId,
  onClick,
}: ExpandRowButtonProps) {
  const translate = useTranslate();
  return (
    <IconButton
      {...(className ? { className } : {})}
      label={translate(expanded ? "ra.action.close" : "ra.action.expand")}
      icon={<Icon icon={expanded ? "ra:collapse" : "ra:expand"} />}
      variant="ghost"
      size="sm"
      aria-expanded={expanded}
      {...(expandContentId ? { "aria-controls": expandContentId } : {})}
      {...(onClick ? { onClick } : {})}
    />
  );
});
