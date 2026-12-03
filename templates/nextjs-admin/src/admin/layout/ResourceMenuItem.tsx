import { Icon } from "@astryxdesign/core/Icon";
import {
  useCanAccessResources,
  useCreatePath,
  useGetResourceLabel,
  useResourceDefinitions,
} from "ra-core";
import { createElement } from "react";
import { MenuItemLink, type MenuItemLinkProps } from "./MenuItemLink";

export interface ResourceMenuItemProps extends Omit<MenuItemLinkProps, "to"> {
  name: string;
  to?: MenuItemLinkProps["to"];
}

/** 리소스 목록 링크. list 권한이 없으면 그리지 않는다. */
export function ResourceMenuItem({ name, ...rest }: ResourceMenuItemProps) {
  const resources = useResourceDefinitions();
  // useCanAccess({ action: "list", resource })의 질의 키는 ListBase의 useIsAuthPending이 읽는다. 좁은 화면의
  // AppShell은 닫힌 서랍 메뉴를 숨긴 Activity로 미리 그려 그 질의가 시작하지 않은 채 남고 목록이 로딩에 멈춘다.
  const { canAccess, error, isPending } = useCanAccessResources({
    action: "list",
    resources: [name],
  });
  const getResourceLabel = useGetResourceLabel();
  const createPath = useCreatePath();
  const resource = resources[name];
  if (!resource || isPending || canAccess?.[name] !== true || error != null) return null;
  return (
    <MenuItemLink
      to={createPath({ resource: name, type: "list" })}
      primaryText={getResourceLabel(name, 2)}
      leftIcon={resource.icon ? createElement(resource.icon) : <Icon icon="ra:list" />}
      {...rest}
    />
  );
}
