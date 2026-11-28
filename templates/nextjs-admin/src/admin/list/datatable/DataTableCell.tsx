import { HStack } from "@astryxdesign/core/Stack";
import { TableCell } from "@astryxdesign/core/Table";
import { useDataTableStoreContext, useRecordContext, useStore } from "ra-core";
import { createElement, memo } from "react";
import { TextField } from "../../field/TextField";
import type { DataTableColumnProps } from "./DataTableColumn";

export const hAlign = { left: "start", center: "center", right: "end" } as const;

export const joinClass = (...names: (string | false | undefined)[]) =>
  names.filter(Boolean).join(" ");

/** 열 선택기가 숨긴 열인지 본다. 키는 source, 없으면 문자열 label이다(ra-core와 같다). */
export function useIsColumnHidden({ source, label }: DataTableColumnProps) {
  const { storeKey, defaultHiddenColumns } = useDataTableStoreContext();
  const [hiddenColumns] = useStore<string[]>(storeKey, defaultHiddenColumns);
  return hiddenColumns.includes(source ?? (label as string));
}

export const DataTableCell = memo(function DataTableCell(props: DataTableColumnProps) {
  const { align = "left", cellClassName, children, className, field, render, source } = props;
  const record = useRecordContext();
  const hidden = useIsColumnHidden(props);
  if (hidden) return null;
  if (!render && !field && !children && !source) {
    throw new Error(
      "Missing at least one of the following props: render, field, children, or source",
    );
  }
  return (
    <TableCell className={joinClass(className, cellClassName, `column-${source}`)}>
      <HStack hAlign={hAlign[align]}>
        {children ??
          (render
            ? record && render(record)
            : field
              ? createElement(field, { source })
              : source && <TextField source={source} />)}
      </HStack>
    </TableCell>
  );
});
