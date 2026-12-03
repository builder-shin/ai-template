import { DropdownMenu, DropdownMenuItem } from "@astryxdesign/core/DropdownMenu";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import {
  useCanAccess,
  useCreatePath,
  useGetRecordRepresentation,
  useGetResourceLabel,
  useRecordContext,
  useResourceContext,
  useResourceDefinition,
  useResourceTranslation,
  useTranslate,
} from "ra-core";
import type { ComponentProps } from "react";
import { useDeleteAction } from "../button/DeleteButton";

type IconName = ComponentProps<typeof Icon>["icon"];

export type RowAction = "show" | "edit" | "delete";

export interface RowActionsProps {
  className?: string;
  /** 보일 동작. 기본은 리소스에 화면이 있고 canAccess가 허락하는 것 전부다. */
  actions?: RowAction[];
}

// react-admin에 없는 이름이다. 행 끝 `⋯` 메뉴로, DataTable.Col의 children으로 쓴다.
export function RowActions({ className, actions = ["show", "edit", "delete"] }: RowActionsProps) {
  const translate = useTranslate();
  const record = useRecordContext();
  const resource = useResourceContext();
  if (!resource) throw new Error("<RowActions>는 Resource 안이나 resource prop이 필요하다.");
  const definition = useResourceDefinition({ resource });
  const createPath = useCreatePath();
  const getResourceLabel = useGetResourceLabel();
  const representation = useGetRecordRepresentation(resource)(record);
  const options = {
    name: getResourceLabel(resource, 1),
    recordRepresentation: typeof representation === "string" ? representation : String(record?.id),
  };
  const labelOptions = (type: "show" | "edit") => ({
    resourceI18nKey: `resources.${resource}.action.${type}`,
    baseI18nKey: `ra.action.${type}`,
    options,
  });
  const showLabel = useResourceTranslation(labelOptions("show"));
  const editLabel = useResourceTranslation(labelOptions("edit"));
  const canShow = useCanAccess({ action: "show", resource, ...(record ? { record } : {}) });
  const canEdit = useCanAccess({ action: "edit", resource, ...(record ? { record } : {}) });
  // 행 메뉴의 삭제는 늘 확인 대화상자를 거친다.
  const del = useDeleteAction({ mutationMode: "pessimistic", redirect: false });
  if (!record) return null;
  const items = [
    actions.includes("show") &&
      definition.hasShow &&
      canShow.canAccess && ["show", showLabel, "ra:show" as const],
    actions.includes("edit") &&
      definition.hasEdit &&
      canEdit.canAccess && ["edit", editLabel, "ra:edit" as const],
  ].filter(Boolean) as [RowAction, string, IconName][];
  const showDelete = actions.includes("delete") && del;
  if (items.length === 0 && !showDelete) return null;
  const name = translate("app.row.actions", {
    name: options.recordRepresentation,
    _: "Row actions",
  });
  return (
    <>
      <DropdownMenu
        alignment="end"
        renderTrigger={(trigger) => (
          <IconButton
            {...trigger}
            className={className}
            label={name}
            icon={<Icon icon="ra:more" />}
            variant="ghost"
            size="sm"
            onClick={(event) => {
              event.stopPropagation();
              trigger.onClick?.(event);
            }}
          />
        )}
      >
        {items.map(([type, label, icon]) => (
          <DropdownMenuItem
            key={type}
            label={String(label)}
            icon={<Icon icon={icon} />}
            href={createPath({ type, resource, id: record.id })}
            onClick={(event) => event.stopPropagation()}
          />
        ))}
        {showDelete && (
          <DropdownMenuItem
            label={del.label}
            icon={<Icon icon="ra:delete" />}
            variant="destructive"
            isDisabled={del.isDisabled}
            onClick={(event) => {
              event.stopPropagation();
              del.start();
            }}
          />
        )}
      </DropdownMenu>
      {showDelete && del.confirm}
    </>
  );
}
