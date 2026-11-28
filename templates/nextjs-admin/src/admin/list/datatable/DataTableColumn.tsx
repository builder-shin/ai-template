import {
  genericMemo,
  useDataTableRenderContext,
  type ExtractRecordPaths,
  type HintedString,
  type SortPayload,
} from "ra-core";
import type { ElementType, ReactNode } from "react";
import { ColumnsSelectorItem } from "./ColumnsSelectorItem";
import { DataTableCell } from "./DataTableCell";
import { DataTableHeadCell } from "./DataTableHeadCell";

export interface DataTableColumnProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
> {
  align?: "left" | "center" | "right";
  cellClassName?: string;
  children?: ReactNode;
  className?: string;
  disableSort?: boolean;
  field?: ElementType;
  headerClassName?: string;
  label?: ReactNode;
  render?: (record: RecordType) => ReactNode;
  sortByOrder?: SortPayload["order"];
  source?: HintedString<ExtractRecordPaths<RecordType>>;
}

/** 그리는 자리(머리·몸통·발·열 선택기)에 따라 머리 칸, 값 칸, 선택기 항목이 된다. */
function DataTableColumnImpl<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: DataTableColumnProps<RecordType>,
) {
  const column = props as DataTableColumnProps;
  switch (useDataTableRenderContext()) {
    case "columnsSelector":
      return <ColumnsSelectorItem {...column} />;
    case "header":
      return <DataTableHeadCell {...column} />;
    case "data":
    case "footer":
      return <DataTableCell {...column} />;
  }
  return null;
}

export const DataTableColumn = genericMemo(DataTableColumnImpl);
