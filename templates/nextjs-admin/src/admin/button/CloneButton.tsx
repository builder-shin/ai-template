import { Icon } from "@astryxdesign/core/Icon";
import { useCreatePath, useRecordContext, useResourceContext, type RaRecord } from "ra-core";
import type { MouseEvent, ReactNode } from "react";
import { Button, type ButtonProps } from "./Button";

export interface CloneButtonProps extends Omit<ButtonProps, "children" | "to"> {
  icon?: ReactNode;
  record?: RaRecord;
  resource?: string;
  scrollToTop?: boolean;
}

const omitId = ({ id: _, ...rest }: RaRecord) => rest;

/**
 * 생성 화면으로 가며 id를 뺀 레코드를 `?source=`로 넘긴다. ra-core useRecordFromLocation이 읽는다.
 * react-admin처럼 권한은 보지 않는다(권한 버전은 Enterprise ra-rbac다).
 */
export function CloneButton({
  icon = <Icon icon="ra:clone" />,
  label = "ra.action.clone",
  onClick,
  scrollToTop = true,
  ...props
}: CloneButtonProps) {
  const resource = useResourceContext(props);
  if (!resource) {
    throw new Error(
      "<CloneButton> components should be used inside a <Resource> component or provided the resource prop.",
    );
  }
  const record = useRecordContext(props);
  const createPath = useCreatePath();
  const pathname = createPath({ resource, type: "create" });
  const { record: _record, resource: _resource, ...rest } = props;
  return (
    <Button
      label={label}
      to={{
        pathname,
        search: record ? `?source=${encodeURIComponent(JSON.stringify(omitId(record)))}` : "",
        state: { _scrollToTop: scrollToTop },
      }}
      // 행 클릭으로 번지지 않게 막는다.
      onClick={(event: MouseEvent) => {
        event.stopPropagation();
        onClick?.(event);
      }}
      {...rest}
    >
      {icon}
    </Button>
  );
}
