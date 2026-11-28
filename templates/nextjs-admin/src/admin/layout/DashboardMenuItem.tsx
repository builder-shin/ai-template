import { Icon } from "@astryxdesign/core/Icon";
import { useBasename } from "ra-core";
import { MenuItemLink, type MenuItemLinkProps } from "./MenuItemLink";

export interface DashboardMenuItemProps extends Omit<MenuItemLinkProps, "to"> {
  to?: MenuItemLinkProps["to"];
}

/** `/`의 대시보드로 가는 메뉴 항목. */
export function DashboardMenuItem({
  leftIcon = <Icon icon="ra:dashboard" />,
  to,
  primaryText = "ra.page.dashboard",
  ...rest
}: DashboardMenuItemProps) {
  const basename = useBasename();
  return (
    <MenuItemLink
      leftIcon={leftIcon}
      to={to ?? `${basename}/`}
      primaryText={primaryText}
      {...rest}
    />
  );
}
