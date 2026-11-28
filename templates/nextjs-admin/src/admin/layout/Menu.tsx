import { Icon } from "@astryxdesign/core/Icon";
import { SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import {
  useCanAccess,
  useCreatePath,
  useDefaultTitle,
  useGetResourceLabel,
  useLocation,
  useResourceDefinitions,
  useTranslate,
} from "ra-core";
import { createContext, createElement, useContext, type ReactNode } from "react";

const DenseContext = createContext(false);

export interface MenuItemProps {
  to: string;
  primaryText: string;
  leftIcon?: ReactNode;
  className?: string;
}

function MenuItem({ to, primaryText, leftIcon, className }: MenuItemProps) {
  const dense = useContext(DenseContext);
  const { pathname } = useLocation();
  return (
    <SideNavItem
      className={className}
      label={primaryText}
      href={to}
      icon={leftIcon}
      size={dense ? "sm" : "md"}
      isSelected={pathname === to || pathname.startsWith(`${to}/`)}
    />
  );
}

export interface ResourceMenuItemProps extends Omit<MenuItemProps, "to" | "primaryText"> {
  name: string;
  to?: string;
  primaryText?: string;
}

/** 리소스 목록 링크. list 권한이 없으면 그리지 않는다. */
function ResourceMenuItem({ name, ...rest }: ResourceMenuItemProps) {
  const resources = useResourceDefinitions();
  const { canAccess, error, isPending } = useCanAccess({ action: "list", resource: name });
  const getResourceLabel = useGetResourceLabel();
  const createPath = useCreatePath();
  const resource = resources[name];
  if (!resource || isPending || canAccess === false || error != null) return null;
  return (
    <MenuItem
      to={createPath({ resource: name, type: "list" })}
      primaryText={getResourceLabel(name, 2)}
      leftIcon={resource.icon ? createElement(resource.icon) : <Icon icon="ra:list" />}
      {...rest}
    />
  );
}

function ResourceMenuItems() {
  const resources = useResourceDefinitions();
  return Object.keys(resources)
    .filter((name) => resources[name]?.hasList)
    .map((name) => <ResourceMenuItem key={name} name={name} />);
}

export interface MenuProps {
  children?: ReactNode;
  className?: string;
  dense?: boolean;
}

export function Menu({ children, className, dense = false }: MenuProps) {
  const translate = useTranslate();
  const title = useDefaultTitle();
  return (
    <DenseContext.Provider value={dense}>
      <SideNavSection
        className={className}
        title={typeof title === "string" ? translate(title, { _: title }) : ""}
        isHeaderHidden
      >
        {children ?? <ResourceMenuItems />}
      </SideNavSection>
    </DenseContext.Provider>
  );
}

Menu.Item = MenuItem;
Menu.ResourceItem = ResourceMenuItem;
Menu.ResourceItems = ResourceMenuItems;
