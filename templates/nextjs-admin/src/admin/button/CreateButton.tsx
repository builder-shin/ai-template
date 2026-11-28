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

export interface CreateButtonProps {
  className?: string;
  icon?: ReactNode;
  label?: string;
  resource?: string;
  /** MUI와 달리 경로 문자열만 받는다(Astryx Button href). */
  to?: string;
}

export function CreateButton({
  className,
  icon = <Icon icon="ra:create" />,
  label: labelProp,
  to,
  ...props
}: CreateButtonProps) {
  const resource = useResourceContext(props);
  if (!resource) {
    throw new Error(
      "<CreateButton> components should be used inside a <Resource> component or provided the resource prop.",
    );
  }
  const { canAccess, isPending } = useCanAccess({ action: "create", resource });
  const createPath = useCreatePath();
  const getResourceLabel = useGetResourceLabel();
  const label = useResourceTranslation({
    resourceI18nKey: `resources.${resource}.action.create`,
    baseI18nKey: "ra.action.create",
    options: { name: getResourceLabel(resource, 1) },
    userText: labelProp,
  });
  if (!canAccess || isPending) return null;
  return (
    <Button
      className={className}
      href={to ?? createPath({ resource, type: "create" })}
      icon={icon}
      label={String(label)}
      variant="primary"
    />
  );
}
