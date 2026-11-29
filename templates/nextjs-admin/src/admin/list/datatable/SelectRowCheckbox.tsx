import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import {
  useDataTableCallbacksContext,
  useDataTableSelectedIdsContext,
  useRecordContext,
  useTranslate,
} from "ra-core";
import { memo, type MouseEvent } from "react";

/** 이 행의 선택 체크박스. 클릭 이벤트를 넘겨 shift+클릭 범위 선택을 살린다. */
export const SelectRowCheckbox = memo(function SelectRowCheckbox() {
  const { handleToggleItem, isRowSelectable } = useDataTableCallbacksContext();
  const selectedIds = useDataTableSelectedIdsContext();
  const translate = useTranslate();
  const record = useRecordContext();
  if (!record) throw new Error("SelectRowTableCell can only be used within a RecordContext");
  const selectable = !isRowSelectable || isRowSelectable(record);

  const handleToggleSelection = (event: MouseEvent) => {
    if (!selectable || !handleToggleItem) return;
    handleToggleItem(record.id, event);
    event.stopPropagation();
  };

  return (
    <CheckboxInput
      className="select-item"
      label={translate("ra.action.select_row", { _: "Select this row" })}
      isLabelHidden
      isDisabled={!selectable}
      value={selectable && !!selectedIds?.includes(record.id)}
      onClick={handleToggleSelection}
    />
  );
});
