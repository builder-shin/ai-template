import { Button } from "@astryxdesign/core/Button";
import {
  useCanAccess,
  useCreatePath,
  useGetRecordRepresentation,
  useGetResourceLabel,
  useRecordContext,
  useResourceContext,
  useResourceTranslation,
  type RaRecord,
} from "ra-core";
import type { MouseEvent, ReactNode } from "react";

export interface EditButtonProps<RecordType extends RaRecord = RaRecord> {
  className?: string;
  icon?: ReactNode;
  label?: string;
  record?: RecordType;
  resource?: string;
  /** Astryx Button href로는 라우터 state를 실을 수 없어 받기만 한다. */
  scrollToTop?: boolean;
}

/** EditButton·ShowButton 공통. 행 클릭으로 번지지 않게 클릭 전파를 막는다. */
export function useRecordButton(
  type: "edit" | "show",
  { label: labelProp, ...props }: Omit<EditButtonProps, "className" | "icon" | "scrollToTop">,
) {
  const resource = useResourceContext(props);
  if (!resource) {
    throw new Error(
      `<${type === "edit" ? "Edit" : "Show"}Button> components should be used inside a <Resource> component or provided with a resource prop. (The <Resource> component set the resource prop for all its children).`,
    );
  }
  const record = useRecordContext(props);
  const createPath = useCreatePath();
  const { canAccess, isPending } = useCanAccess({
    action: type,
    resource,
    ...(record ? { record } : {}),
  });
  const getResourceLabel = useGetResourceLabel();
  const representation = useGetRecordRepresentation()(record);
  const label = useResourceTranslation({
    resourceI18nKey: `resources.${resource}.action.${type}`,
    baseI18nKey: `ra.action.${type}`,
    options: {
      name: getResourceLabel(resource, 1),
      recordRepresentation:
        typeof representation === "string" ? representation : representation?.toString(),
    },
    userText: labelProp,
  });
  if (!record || !canAccess || isPending) return null;
  return {
    href: createPath({ type, resource, id: record.id }),
    label: String(label),
    onClick: (event: MouseEvent) => event.stopPropagation(),
  };
}

export function EditButton({ className, icon, scrollToTop: _, ...props }: EditButtonProps) {
  const button = useRecordButton("edit", props);
  return button && <Button className={className} icon={icon} variant="ghost" {...button} />;
}
