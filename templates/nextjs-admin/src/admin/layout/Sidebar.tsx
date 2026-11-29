import { SideNav } from "@astryxdesign/core/SideNav";
import type { ReactNode } from "react";
import { useSidebarState } from "./useSidebarState";

export interface SidebarProps {
  children?: ReactNode;
  className?: string;
}

export function Sidebar({ children, className }: SidebarProps) {
  const [open, setOpen] = useSidebarState();
  return (
    <SideNav
      className={className ?? ""}
      collapsible={{ isCollapsed: !open, onCollapsedChange: (collapsed) => setOpen(!collapsed) }}
    >
      {children}
    </SideNav>
  );
}
