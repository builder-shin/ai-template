import { Card } from "@astryxdesign/core/Card";
import { VStack } from "@astryxdesign/core/Stack";
import { Table } from "@astryxdesign/core/Table";
import {
  DataTableBase,
  DataTableRenderContext,
  useCanAccess,
  useListContextWithProps,
  useResourceContext,
  useStore,
  type DataTableBaseProps,
  type RaRecord,
  type RowClickFunctionBase,
} from "ra-core";
import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from "react";
import { BulkDeleteButton } from "../button/BulkDeleteButton";
import { ListNoResults } from "./ListNoResults";
import { BulkActionsToolbar } from "./datatable/BulkActionsToolbar";
import { ColumnsSelector } from "./datatable/ColumnsSelector";
import { DataTableBody, DataTableRowClassNameContext } from "./datatable/DataTableBody";
import { DataTableColumn } from "./datatable/DataTableColumn";
import { DataTableHead } from "./datatable/DataTableHead";
import { DataTableLoading, type DataTableLoadingProps } from "./datatable/DataTableLoading";
import { DataTableNumberColumn } from "./datatable/DataTableNumberColumn";

export type { DataTableColumnProps } from "./datatable/DataTableColumn";
// react-admin에 없는 이름이다. 진입점은 DataTable과 함께 낸다.
export { RowActions, type RowActionsProps, type RowAction } from "./RowActions";

// 로딩 칸은 DataTable이 DataTableLoading으로 채운다. Partial이라 그 prop을 따로 빼지 않는다.
export interface DataTableProps<RecordType extends RaRecord = RaRecord> extends Omit<
  Partial<DataTableBaseProps<RecordType>>,
  "hasBulkActions" | "empty"
> {
  body?: ComponentType<{ children?: ReactNode }>;
  /** false면 선택 칸과 선택 툴바가 없다. */
  bulkActionButtons?: ReactNode;
  bulkActionsToolbar?: ReactNode;
  className?: string;
  empty?: ReactNode;
  foot?: ComponentType<{ children?: ReactNode }>;
  head?: ComponentType<{ children?: ReactNode }>;
  rowClick?: string | RowClickFunctionBase<RecordType> | false;
  /** react-admin rowSx 자리. 행마다 className을 더한다. */
  rowClassName?: (record: RecordType, index: number) => string | undefined;
  size?: "small" | "medium";
}

const DefaultFoot = (_props: { children?: ReactNode }) => null;
const defaultBulkActionButtons = <BulkDeleteButton />;

/**
 * Fragment 안의 열을 펼친다. 로딩 칸 수·순서·열 선택기가 같은 열 목록을 쓴다(D23).
 * Children.toArray는 Fragment마다 키를 .0부터 다시 매기므로 바깥 키를 앞에 붙여 겹치지 않게 한다.
 */
function flattenColumns(children: ReactNode, prefix = ""): ReactNode[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return [child];
    const key = `${prefix}${String(child.key)}`;
    return child.type === Fragment
      ? flattenColumns(child.props.children, `${key}/`)
      : [prefix ? cloneElement(child, { key }) : child];
  });
}

// columnRanks[rank]의 열이 rank 자리에 온다(react-admin reorderChildren).
const reorderChildren = (children: ReactNode[], columnRanks: number[]) =>
  children.reduce<ReactNode[]>((acc, child, index) => {
    const rank = columnRanks.indexOf(index);
    acc[rank === -1 ? index : rank] = child;
    return acc;
  }, []);

function DataTableImpl<RecordType extends RaRecord = RaRecord>(props: DataTableProps<RecordType>) {
  const resource = useResourceContext(props);
  const { canAccess: canDelete } = useCanAccess({
    ...(resource ? { resource } : {}),
    action: "delete",
    ...(props.bulkActionButtons === false ? { enabled: false } : {}),
  });
  const {
    body: Body = DataTableBody,
    bulkActionButtons = canDelete ? defaultBulkActionButtons : false,
    bulkActionsToolbar,
    children,
    className,
    empty,
    expand,
    foot: Foot = DefaultFoot,
    head: Head = DataTableHead,
    hover = true,
    rowClassName,
    size = "small",
  } = props;
  const { onToggleItem } = useListContextWithProps(props);
  const hasBulkActions = !!bulkActionButtons;
  const density = size === "small" ? "compact" : "balanced";
  const storeKey = props.storeKey || `${resource}.datatable`;
  const [columnRanks] = useStore<number[]>(`${storeKey}_columnRanks`);
  const flatChildren = flattenColumns(children);
  const columns = columnRanks ? reorderChildren(flatChildren, columnRanks) : flatChildren;

  return (
    <DataTableBase<RecordType>
      {...props}
      hover={hover}
      hasBulkActions={hasBulkActions}
      loading={
        <DataTableLoading
          {...(className ? { className } : {})}
          expand={expand as DataTableLoadingProps["expand"]}
          hasBulkActions={hasBulkActions}
          nbChildren={flatChildren.length}
          size={size}
        />
      }
      empty={empty === undefined ? <ListNoResults {...(resource ? { resource } : {})} /> : empty}
    >
      <DataTableRowClassNameContext.Provider
        value={rowClassName as (record: RaRecord, index: number) => string | undefined}
      >
        <VStack className={className} gap={2}>
          {/* 표 상자의 테두리·모서리(8px)는 slate 테마의 card variant:transparent가 맡는다. 다른 카드는 14px다. */}
          <Card variant="transparent" padding={0} className="RaDataTableBox">
            <Table density={density} hasHover={hover}>
              <DataTableRenderContext.Provider value="header">
                <Head>{columns}</Head>
              </DataTableRenderContext.Provider>
              <Body>{columns}</Body>
              <DataTableRenderContext.Provider value="footer">
                <Foot>{columns}</Foot>
              </DataTableRenderContext.Provider>
            </Table>
          </Card>
          {/* 선택 툴바는 표 아래에 붙어 긴 표에서는 화면 아래에 떠 있다. onToggleItem이 없으면(목록 밖 단독 사용) 그리지 않는다. */}
          {onToggleItem &&
            (bulkActionsToolbar ??
              (hasBulkActions && (
                <BulkActionsToolbar>
                  {isValidElement(bulkActionButtons)
                    ? (bulkActionButtons as ReactElement)
                    : defaultBulkActionButtons}
                </BulkActionsToolbar>
              )))}
        </VStack>
      </DataTableRowClassNameContext.Provider>
      <DataTableRenderContext.Provider value="columnsSelector">
        <ColumnsSelector>{flatChildren}</ColumnsSelector>
      </DataTableRenderContext.Provider>
    </DataTableBase>
  );
}

export const DataTable = Object.assign(DataTableImpl, {
  Col: DataTableColumn,
  NumberCol: DataTableNumberColumn,
});
