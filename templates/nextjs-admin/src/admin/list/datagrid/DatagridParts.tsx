import {
  cloneElement,
  createContext,
  createElement,
  isValidElement,
  memo,
  useContext,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from "react";
import { shallowEqual } from "ra-core";
import { DataTableBody } from "../datatable/DataTableBody";
import { DataTableCell, joinClass } from "../datatable/DataTableCell";
import type { DataTableColumnProps } from "../datatable/DataTableColumn";
import { DataTableHead, type DataTableHeadProps } from "../datatable/DataTableHead";
import { DataTableHeadCell, type DataTableHeadCellProps } from "../datatable/DataTableHeadCell";
import { DataTableLoading, type DataTableLoadingProps } from "../datatable/DataTableLoading";
import { DataTableRow, type DataTableRowProps } from "../datatable/DataTableRow";

type Align = NonNullable<DataTableColumnProps["align"]>;

/** Datagrid가 열로 읽는 필드 props(react-admin DatagridField). */
export interface DatagridFieldProps {
  cellClassName?: string;
  headerClassName?: string;
  label?: ReactNode;
  sortable?: boolean;
  sortBy?: string;
  sortByOrder?: DataTableColumnProps["sortByOrder"];
  source?: string;
  textAlign?: Align;
}

export type DatagridField = ReactElement<DatagridFieldProps>;

/**
 * 필드 요소를 DataTable 열 props로 바꾼다(D14). 정렬·정렬 기준은 필드 부품의 정적 값
 * (NumberField.textAlign 등)도 읽는다.
 */
export function fieldToColumnProps(field: DatagridField): DataTableHeadCellProps {
  const { cellClassName, headerClassName, label, sortable, sortBy, sortByOrder, source } =
    field.props;
  const type = field.type as { sortable?: boolean; textAlign?: Align };
  const align = field.props.textAlign ?? type.textAlign;
  return {
    ...(source ? { source } : {}),
    ...(label !== undefined ? { label } : {}),
    ...(sortBy ? { sortBy } : {}),
    ...(sortByOrder ? { sortByOrder } : {}),
    ...(align ? { align } : {}),
    ...(headerClassName ? { headerClassName } : {}),
    ...(cellClassName ? { cellClassName } : {}),
    disableSort: sortable === false || type.sortable === false,
  };
}

/** 요소면 props를 더해 복제하고 부품이면 만든다(react-admin createOrCloneElement). */
export type DatagridSlot<P> = ReactElement<P> | ComponentType<P>;
export const renderSlot = <P extends object>(slot: DatagridSlot<P>, props: P) =>
  isValidElement(slot) ? cloneElement(slot, props) : createElement(slot, props);

export interface DatagridHeaderCellProps {
  className?: string;
  field: DatagridField;
}

/** 필드 하나의 머리 칸. DataTableHeadCell을 감싼다. */
export const DatagridHeaderCell = memo(function DatagridHeaderCell({
  className,
  field,
}: DatagridHeaderCellProps) {
  return <DataTableHeadCell {...fieldToColumnProps(field)} {...(className ? { className } : {})} />;
});

export interface DatagridCellProps {
  className?: string;
  field: DatagridField;
}

/** 필드 하나의 값 칸. DataTableCell 안에 필드를 그린다. */
export function DatagridCell({ className, field }: DatagridCellProps) {
  return (
    <DataTableCell {...fieldToColumnProps(field)} {...(className ? { className } : {})}>
      {field}
    </DataTableCell>
  );
}

export type DatagridHeaderProps = DataTableHeadProps;
/** 머리 줄. DataTableHead와 같고 펼침·선택 상태는 DataTable 문맥에서 읽는다. */
export function DatagridHeader(props: DatagridHeaderProps) {
  return <DataTableHead {...props} />;
}

export type DatagridRowProps = DataTableRowProps;
/** 한 행. DataTableRow와 같고 rowClick·펼침·선택은 DataTable 문맥에서 읽는다. */
export function DatagridRow(props: DatagridRowProps) {
  return <DataTableRow {...props} />;
}
// react-admin areEqual: optimized의 요점은 열(children)·expand가 새로 만들어져도 행을 다시 그리지 않는 것이다.
const areEqual = (
  { children: _1, expand: _2, ...previous }: DatagridRowProps & { expand?: unknown },
  { children: _3, expand: _4, ...next }: DatagridRowProps & { expand?: unknown },
) => shallowEqual(previous, next);
export const PureDatagridRow = memo(DatagridRow, areEqual);

export type DatagridLoadingProps = DataTableLoadingProps;
export function DatagridLoading(props: DatagridLoadingProps) {
  return <DataTableLoading {...props} />;
}

export interface DatagridBodyProps {
  children?: ReactNode;
  className?: string;
  /** react-admin처럼 행 요소를 받아 행마다 복제한다. */
  row?: ReactElement<DatagridRowProps>;
}

const defaultRow = <DatagridRow />;
// 행 요소가 바뀌어도 DataTableBody에 넘기는 부품은 같게 두어 행을 다시 마운트하지 않는다.
const RowElementContext = createContext<ReactElement<DatagridRowProps>>(defaultRow);
function RowFromElement(props: DatagridRowProps) {
  return cloneElement(useContext(RowElementContext), props);
}

export function DatagridBody({ children, className, row = defaultRow }: DatagridBodyProps) {
  return (
    <RowElementContext.Provider value={row}>
      <DataTableBody className={joinClass("datagrid-body", className)} row={RowFromElement}>
        {children}
      </DataTableBody>
    </RowElementContext.Provider>
  );
}

const pureRow = <PureDatagridRow />;
export const PureDatagridBody = memo(function PureDatagridBody(props: DatagridBodyProps) {
  return <DatagridBody row={pureRow} {...props} />;
});
