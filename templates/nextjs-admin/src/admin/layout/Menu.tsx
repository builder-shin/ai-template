import { SideNavSection } from "@astryxdesign/core/SideNav";
import { useDefaultTitle, useHasDashboard, useTranslate } from "ra-core";
import type { ReactNode } from "react";
import { DashboardMenuItem } from "./DashboardMenuItem";
import { MenuDenseContext, MenuItemLink } from "./MenuItemLink";
import { ResourceMenuItem } from "./ResourceMenuItem";
import { ResourceMenuGroups, ResourceMenuItems, useResourceMenuGroups } from "./ResourceMenuItems";

export interface MenuProps {
  children?: ReactNode;
  className?: string;
  dense?: boolean;
}

export function Menu({ children, className, dense = false }: MenuProps) {
  const translate = useTranslate();
  const title = useDefaultTitle();
  const hasDashboard = useHasDashboard();
  const { ungrouped } = useResourceMenuGroups();
  return (
    <MenuDenseContext.Provider value={dense}>
      <SideNavSection
        className={className}
        title={typeof title === "string" ? translate(title, { _: title }) : ""}
        isHeaderHidden
      >
        {hasDashboard && !children && <DashboardMenuItem />}
        {children ?? ungrouped.map((name) => <ResourceMenuItem key={name} name={name} />)}
      </SideNavSection>
      {!children && <ResourceMenuGroups />}
    </MenuDenseContext.Provider>
  );
}

// react-admin과 같이 항목 부품을 정적 멤버로도 낸다.
Menu.Item = MenuItemLink;
Menu.DashboardItem = DashboardMenuItem;
Menu.ResourceItem = ResourceMenuItem;
Menu.ResourceItems = ResourceMenuItems;
