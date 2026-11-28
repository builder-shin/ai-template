import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { useTranslate } from "ra-core";
import { useSidebarState } from "./useSidebarState";

export interface SidebarToggleButtonProps {
  className?: string;
}

/** 사이드바를 열고 닫는 버튼. */
export function SidebarToggleButton({ className }: SidebarToggleButtonProps) {
  const translate = useTranslate();
  const [open, setOpen] = useSidebarState();
  const label = translate(open ? "ra.action.close_menu" : "ra.action.open_menu", {
    _: "Open/Close menu",
  });
  return (
    <IconButton
      className={className}
      icon={<Icon icon="ra:menu" />}
      label={label}
      tooltip={label}
      variant="ghost"
      onClick={() => setOpen(!open)}
    />
  );
}
