import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import {
  useDataTableCallbacksContext,
  useDataTableDataContext,
  useDataTableSelectedIdsContext,
  useTranslate,
} from "ra-core";

/** 이 쪽의 선택 가능한 행을 모두 고르거나, 이 쪽의 행만 푼다. 다른 쪽 선택은 남는다. */
export function SelectPageCheckbox() {
  const data = useDataTableDataContext();
  const { isRowSelectable, onSelect } = useDataTableCallbacksContext();
  const selectedIds = useDataTableSelectedIdsContext();
  const translate = useTranslate();

  const handleSelectAll = (checked: boolean) => {
    if (!onSelect || !selectedIds || !data) return;
    onSelect(
      checked
        ? selectedIds.concat(
            data
              .filter(
                (record) =>
                  !selectedIds.includes(record.id) && (!isRowSelectable || isRowSelectable(record)),
              )
              .map((record) => record.id),
          )
        : selectedIds.filter((id) => !data.some((record) => record.id === id)),
    );
  };

  const selectableIds = (data ?? [])
    .filter((record) => !isRowSelectable || isRowSelectable(record))
    .map((record) => record.id);

  return (
    <CheckboxInput
      className="select-all"
      label={translate("ra.action.select_all", { _: "Select all" })}
      isLabelHidden
      value={
        !!selectedIds &&
        selectedIds.length > 0 &&
        selectableIds.length > 0 &&
        selectableIds.every((id) => selectedIds.includes(id))
      }
      onChange={handleSelectAll}
      onClick={(event) => event.stopPropagation()}
    />
  );
}
