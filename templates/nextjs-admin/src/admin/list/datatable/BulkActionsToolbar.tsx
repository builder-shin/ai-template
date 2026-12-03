import { TableSelectionToolbar } from "@astryxdesign/core/Table";
import { useListContext, useTranslate } from "ra-core";
import { isValidElement, type ReactNode } from "react";
import { SelectAllButton } from "../../button/SelectAllButton";

export interface BulkActionsToolbarProps {
  children?: ReactNode;
  className?: string;
  label?: string;
  selectAllButton?: ReactNode;
}

const defaultSelectAllButton = <SelectAllButton />;

/** 행을 고르면 선택 수·선택 해제·모두 선택과 일괄 동작 버튼을 알약 모양으로 표 아래에 띄운다(admin.css). */
export function BulkActionsToolbar({
  children,
  className,
  label = "ra.action.bulk_actions",
  selectAllButton,
}: BulkActionsToolbarProps) {
  const { selectedIds = [], onUnselectItems } = useListContext();
  const translate = useTranslate();
  if (selectedIds.length === 0) return null;
  const countLabel = (count: number) => translate(label, { _: label, smart_count: count });
  return (
    <TableSelectionToolbar
      className={className ? `RaBulkActionsToolbar ${className}` : "RaBulkActionsToolbar"}
      selection={{
        selectedKeys: new Set(selectedIds.map(String)),
        selectedCount: selectedIds.length,
        hasSelection: true,
        clearSelection: () => onUnselectItems(),
      }}
      label={countLabel(selectedIds.length)}
      renderSelectionLabel={countLabel}
      clearLabel={translate("ra.action.unselect")}
      startContent={
        <>
          {selectAllButton !== false &&
            (isValidElement(selectAllButton) ? selectAllButton : defaultSelectAllButton)}
          {children}
        </>
      }
    />
  );
}
