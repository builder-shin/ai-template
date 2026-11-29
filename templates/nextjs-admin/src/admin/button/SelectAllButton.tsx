import { useListContext, type UseGetListOptions } from "ra-core";
import type { MouseEvent } from "react";
import { Button, type ButtonProps } from "./Button";

export interface SelectAllButtonProps extends ButtonProps {
  limit?: number;
  queryOptions?: UseGetListOptions;
}

/** 쪽 나누기와 상관없이 limit까지 고른다. 이 쪽을 다 골랐을 때만 보인다(react-admin과 같다). */
export function SelectAllButton({
  label = "ra.action.select_all_button",
  limit = 250,
  onClick,
  queryOptions,
  ...rest
}: SelectAllButtonProps) {
  const { total, selectedIds, onSelectAll, data } = useListContext();
  const areAllDataSelected = data && data.every((item) => selectedIds.includes(item.id));
  if (total === selectedIds.length || selectedIds.length >= limit || !areAllDataSelected) {
    return null;
  }
  return (
    <Button
      label={label}
      onClick={(event: MouseEvent) => {
        onSelectAll({ limit, ...(queryOptions ? { queryOptions } : {}) });
        onClick?.(event);
      }}
      {...rest}
    />
  );
}
