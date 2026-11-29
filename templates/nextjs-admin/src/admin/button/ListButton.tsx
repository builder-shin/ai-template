import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import {
  useCanAccess,
  useCreatePath,
  useGetResourceLabel,
  useResourceContext,
  useResourceTranslation,
} from "ra-core";
import type { ReactNode } from "react";
import { linkProps, scrollState } from "./Button";

export interface ListButtonProps {
  className?: string;
  icon?: ReactNode;
  label?: string;
  resource?: string;
  /** true면 이동 state에 `_scrollToTop`을 싣는다. */
  scrollToTop?: boolean;
}

/** 목록 화면으로 가는 링크 버튼. 목록 권한이 없으면 그리지 않는다. */
export function ListButton({
  className,
  icon = <Icon icon="ra:list" />,
  label: labelProp,
  scrollToTop = true,
  ...props
}: ListButtonProps) {
  const resource = useResourceContext(props);
  if (!resource) {
    throw new Error(
      "<ListButton> components should be used inside a <Resource> component or provided the resource prop.",
    );
  }
  const { canAccess, isPending } = useCanAccess({ action: "list", resource });
  const createPath = useCreatePath();
  const getResourceLabel = useGetResourceLabel();
  const label = useResourceTranslation({
    resourceI18nKey: `resources.${resource}.action.list`,
    baseI18nKey: "ra.action.list",
    options: { name: getResourceLabel(resource, 1) },
    userText: labelProp,
  });
  if (!canAccess || isPending) return null;
  return (
    <Button
      className={className}
      {...linkProps({
        pathname: createPath({ type: "list", resource }),
        state: scrollState(scrollToTop),
      })}
      icon={icon}
      label={String(label)}
      variant="ghost"
    />
  );
}
