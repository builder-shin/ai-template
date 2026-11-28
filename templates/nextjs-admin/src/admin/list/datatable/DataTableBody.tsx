import { TableBody } from "@astryxdesign/core/Table";
import { RecordContextProvider, useDataTableDataContext, type RaRecord } from "ra-core";
import { createContext, memo, useContext, type ComponentType, type ReactNode } from "react";
import { DataTableRow, type DataTableRowProps } from "./DataTableRow";

export interface DataTableBodyProps {
  children?: ReactNode;
  className?: string;
  row?: ComponentType<DataTableRowProps>;
}

/** DataTable의 rowClassName(react-admin rowSx 자리)을 몸통에 넘긴다. */
export const DataTableRowClassNameContext = createContext<
  ((record: RaRecord, index: number) => string | undefined) | undefined
>(undefined);

export const DataTableBody = memo(function DataTableBody({
  children,
  className,
  row: Row = DataTableRow,
}: DataTableBodyProps) {
  const data = useDataTableDataContext();
  const rowClassName = useContext(DataTableRowClassNameContext);
  return (
    <TableBody className={["datatable-body", className].filter(Boolean).join(" ")}>
      {data?.map((record, rowIndex) => {
        const custom = rowClassName?.(record, rowIndex);
        return (
          <RecordContextProvider value={record} key={record.id ?? `row${rowIndex}`}>
            <Row className={custom ? `RaDataTable-row ${custom}` : "RaDataTable-row"}>
              {children}
            </Row>
          </RecordContextProvider>
        );
      })}
    </TableBody>
  );
});
