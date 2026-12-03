import { useAppShellMobile } from "@astryxdesign/core/AppShell";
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
  // 모바일 폭에서는 AppShell이 서랍 버튼을 그리므로 접기 버튼은 두지 않는다.
  const { isMobile } = useAppShellMobile();
  const label = translate(open ? "ra.action.close_menu" : "ra.action.open_menu", {
    _: "Open/Close menu",
  });
  if (isMobile) return null;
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
