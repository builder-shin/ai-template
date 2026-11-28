import { Icon } from "@astryxdesign/core/Icon";
import { useCanAccess, useCreatePath, useGetResourceLabel, useResourceDefinitions } from "ra-core";
import { createElement } from "react";
import { MenuItemLink, type MenuItemLinkProps } from "./MenuItemLink";

export interface ResourceMenuItemProps extends Omit<MenuItemLinkProps, "to"> {
  name: string;
  to?: MenuItemLinkProps["to"];
}

/** 리소스 목록 링크. list 권한이 없으면 그리지 않는다. */
export function ResourceMenuItem({ name, ...rest }: ResourceMenuItemProps) {
  const resources = useResourceDefinitions();
  const { canAccess, error, isPending } = useCanAccess({ action: "list", resource: name });
  const getResourceLabel = useGetResourceLabel();
  const createPath = useCreatePath();
  const resource = resources[name];
  if (!resource || isPending || canAccess === false || error != null) return null;
  return (
    <MenuItemLink
      to={createPath({ resource: name, type: "list" })}
      primaryText={getResourceLabel(name, 2)}
      leftIcon={resource.icon ? createElement(resource.icon) : <Icon icon="ra:list" />}
      {...rest}
    />
  );
}
