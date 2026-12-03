import { Icon } from "@astryxdesign/core/Icon";
import { SideNav, SideNavHeading } from "@astryxdesign/core/SideNav";
import { useDefaultTitle, useTranslate } from "ra-core";
import type { ReactNode } from "react";
import { SidebarUserCard } from "./SidebarUserCard";
import { useSidebarState } from "./useSidebarState";

// react-admin에 없는 이름이다. 진입점은 Sidebar와 함께 낸다.
export { SidebarUserCard, type SidebarUserCardProps } from "./SidebarUserCard";
export { CommandMenu, type CommandMenuProps } from "./CommandMenu";
export { useCommandItems, type CommandItem } from "./useCommandItems";

export interface SidebarProps {
  children?: ReactNode;
  className?: string;
}

export function Sidebar({ children, className }: SidebarProps) {
  const [open, setOpen] = useSidebarState();
  const translate = useTranslate();
  const title = useDefaultTitle();
  return (
    <SideNav
      className={className ?? ""}
      header={
        <SideNavHeading
          heading={typeof title === "string" ? translate(title, { _: title }) : ""}
          icon={<Icon icon="ra:dashboard" />}
          subheading={translate("app.subtitle", { _: "" })}
        />
      }
      footer={<SidebarUserCard />}
      collapsible={{
        hasButton: false,
        isCollapsed: !open,
        onCollapsedChange: (collapsed) => setOpen(!collapsed),
      }}
    >
      {children}
    </SideNav>
  );
}
