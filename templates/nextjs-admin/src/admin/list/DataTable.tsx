import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  TableSelectionToolbar,
} from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import {
  DataTableBase,
  DataTableRenderContext,
  RecordContextProvider,
  useCanAccess,
  useDataTableCallbacksContext,
  useDataTableConfigContext,
  useDataTableDataContext,
  useDataTableRenderContext,
  useDataTableSelectedIdsContext,
  useDataTableSortContext,
  useDataTableStoreContext,
  useGetPathForRecordCallback,
  useListContextWithProps,
  useNavigate,
  useRecordContext,
  useResourceContext,
  useStore,
  useTranslate,
  useTranslateLabel,
  type DataTableBaseProps,
  type ExtractRecordPaths,
  type HintedString,
  type RaRecord,
  type RowClickFunctionBase,
  type SortPayload,
} from "ra-core";
import {
  Children,
  createElement,
  isValidElement,
  type ElementType,
  type MouseEvent,
  type ReactNode,
} from "react";
import { BulkDeleteButton } from "../button/BulkDeleteButton";
import { TextField } from "../field/TextField";
import { ListNoResults } from "./ListNoResults";

// 로딩 칸은 DataTable이 스켈레톤으로 채운다. Partial이라 그 prop을 따로 빼지 않는다.
export interface DataTableProps<RecordType extends RaRecord = RaRecord> extends Omit<
  Partial<DataTableBaseProps<RecordType>>,
  "hasBulkActions" | "empty" | "expand" | "expandSingle" | "isRowExpandable"
> {
  /** false면 선택 칸과 선택 툴바가 없다. */
  bulkActionButtons?: ReactNode;
  className?: string;
  empty?: ReactNode;
  rowClick?: string | RowClickFunctionBase<RecordType> | false;
  size?: "small" | "medium";
}

const defaultBulkActionButtons = <BulkDeleteButton />;
const SKELETON_ROWS = 5;

function DataTableImpl<RecordType extends RaRecord = RaRecord>(props: DataTableProps<RecordType>) {
  const resource = useResourceContext(props);
  const { canAccess: canDelete } = useCanAccess({
    ...(resource ? { resource } : {}),
    action: "delete",
    ...(props.bulkActionButtons === false ? { enabled: false } : {}),
  });
  const {
    bulkActionButtons = canDelete ? defaultBulkActionButtons : false,
    children,
    className,
    empty,
    hover = true,
    size = "small",
  } = props;
  const { onToggleItem } = useListContextWithProps(props);
  const hasBulkActions = !!bulkActionButtons;
  const density = size === "small" ? "compact" : "balanced";
  const columnCount = Children.count(children) + (hasBulkActions ? 1 : 0);

  const loading = (
    <Table className={className} density={density}>
      <TableBody>
        {Array.from({ length: SKELETON_ROWS }, (_, row) => (
          <TableRow key={row}>
            {Array.from({ length: columnCount }, (_, cell) => (
              <TableCell key={cell}>
                <Skeleton height="1em" index={row} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );

  return (
    <DataTableBase<RecordType>
      {...props}
      hover={hover}
      hasBulkActions={hasBulkActions}
      loading={loading}
      empty={empty === undefined ? <ListNoResults {...(resource ? { resource } : {})} /> : empty}
    >
      <VStack className={className} gap={2}>
        {onToggleItem && hasBulkActions && (
          <SelectionToolbar>
            {isValidElement(bulkActionButtons) ? bulkActionButtons : defaultBulkActionButtons}
          </SelectionToolbar>
        )}
        <Table density={density} hasHover={hover}>
          <TableHeader>
            <DataTableRenderContext.Provider value="header">
              <HeaderRow>{children}</HeaderRow>
            </DataTableRenderContext.Provider>
          </TableHeader>
          <TableBody>
            <BodyRows>{children}</BodyRows>
          </TableBody>
        </Table>
      </VStack>
    </DataTableBase>
  );
}

function SelectionToolbar({ children }: { children: ReactNode }) {
  const selectedIds = useDataTableSelectedIdsContext() ?? [];
  const { onSelect } = useDataTableCallbacksContext();
  const translate = useTranslate();
  if (selectedIds.length === 0) return null;
  const countLabel = (count: number) => translate("ra.action.bulk_actions", { smart_count: count });
  return (
    <TableSelectionToolbar
      selection={{
        selectedKeys: new Set(selectedIds.map(String)),
        selectedCount: selectedIds.length,
        hasSelection: true,
        clearSelection: () => onSelect?.([]),
      }}
      label={countLabel(selectedIds.length)}
      renderSelectionLabel={countLabel}
      clearLabel={translate("ra.action.unselect")}
      startContent={children}
    />
  );
}

function HeaderRow({ children }: { children: ReactNode }) {
  const { hasBulkActions } = useDataTableConfigContext();
  const { handleToggleItem, isRowSelectable, onSelect } = useDataTableCallbacksContext();
  const data = useDataTableDataContext() ?? [];
  const selectedIds = useDataTableSelectedIdsContext() ?? [];
  const translate = useTranslate();
  const selectableIds = data
    .filter((record) => !isRowSelectable || isRowSelectable(record))
    .map((record) => record.id);
  const selectedOnPage = selectableIds.filter((id) => selectedIds.includes(id));
  const value =
    selectableIds.length > 0 && selectedOnPage.length === selectableIds.length
      ? true
      : selectedOnPage.length > 0
        ? "indeterminate"
        : false;
  return (
    <TableRow isHeaderRow>
      {hasBulkActions && handleToggleItem && (
        <TableHeaderCell>
          <CheckboxInput
            label={translate("ra.action.select_all")}
            isLabelHidden
            isDisabled={selectableIds.length === 0}
            value={value}
            onChange={(checked) =>
              onSelect?.(
                checked
                  ? [...new Set([...selectedIds, ...selectableIds])]
                  : selectedIds.filter((id) => !selectableIds.includes(id)),
              )
            }
          />
        </TableHeaderCell>
      )}
      {children}
    </TableRow>
  );
}

function BodyRows({ children }: { children: ReactNode }) {
  const data = useDataTableDataContext();
  return data?.map((record, index) => (
    <RecordContextProvider value={record} key={record.id ?? `row${index}`}>
      <DataRow>{children}</DataRow>
    </RecordContextProvider>
  ));
}

function DataRow({ children }: { children: ReactNode }) {
  const { hasBulkActions } = useDataTableConfigContext();
  const { handleToggleItem, isRowSelectable, rowClick } = useDataTableCallbacksContext();
  const selectedIds = useDataTableSelectedIdsContext() ?? [];
  const record = useRecordContext();
  const resource = useResourceContext();
  const navigate = useNavigate();
  const getPathForRecord = useGetPathForRecordCallback();
  const translate = useTranslate();
  if (!record || !resource) {
    throw new Error("DataTableRow can only be used within a RecordContext and a ResourceContext");
  }
  const selectable = !isRowSelectable || isRowSelectable(record);

  const toggleSelection = (event: MouseEvent) => {
    if (!selectable || !handleToggleItem) return;
    handleToggleItem(record.id, event);
    event.stopPropagation();
  };

  const handleClick = async (event: MouseEvent) => {
    const link = await (typeof rowClick === "function"
      ? rowClick(record.id, resource, record)
      : rowClick);
    if (link === "toggleSelection") return toggleSelection(event);
    const path = await getPathForRecord({
      record,
      resource,
      ...(link === undefined ? {} : { link }),
    });
    if (path === false || path == null) return;
    navigate(path, { state: { _scrollToTop: true } });
  };

  return (
    <TableRow onClick={(event) => void handleClick(event)}>
      {hasBulkActions && handleToggleItem && (
        // 체크박스 클릭은 행 클릭으로 번지지 않는다. shift+클릭 범위 선택을 위해 클릭 이벤트를 넘긴다.
        <TableCell onClick={toggleSelection}>
          <CheckboxInput
            label={translate("ra.action.select_row")}
            isLabelHidden
            isDisabled={!selectable}
            value={selectedIds.includes(record.id)}
          />
        </TableCell>
      )}
      {children}
    </TableRow>
  );
}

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

const hAlign = { left: "start", center: "center", right: "end" } as const;
const oppositeOrder = { ASC: "DESC", DESC: "ASC" } as const;

const joinClass = (...names: (string | undefined)[]) => names.filter(Boolean).join(" ");

function useIsColumnHidden({ source, label }: DataTableColumnProps) {
  const { storeKey, defaultHiddenColumns } = useDataTableStoreContext();
  const [hiddenColumns] = useStore<string[]>(storeKey, defaultHiddenColumns);
  return hiddenColumns.includes(source ?? (label as string));
}

function DataTableColumn<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: DataTableColumnProps<RecordType>,
) {
  const renderContext = useDataTableRenderContext();
  if (renderContext === "header") return <HeadCell {...(props as DataTableColumnProps)} />;
  if (renderContext === "data") return <DataCell {...(props as DataTableColumnProps)} />;
  return null;
}

function HeadCell(props: DataTableColumnProps) {
  const {
    align = "left",
    className,
    disableSort = false,
    headerClassName,
    label,
    sortByOrder = "ASC",
    source,
  } = props;
  const sort = useDataTableSortContext();
  const { handleSort } = useDataTableCallbacksContext();
  const resource = useResourceContext();
  const translate = useTranslate();
  const translateLabel = useTranslateLabel();
  const hidden = useIsColumnHidden(props);
  if (hidden) return null;

  const fieldLabel = translateLabel({
    ...(typeof label === "string" ? { label } : {}),
    ...(resource ? { resource } : {}),
    ...(source ? { source } : {}),
  });
  const title = isValidElement(label) ? label : fieldLabel;
  const active = sort?.field === source;
  const nextOrder = sort && active ? oppositeOrder[sort.order] : sortByOrder;
  const sortable = handleSort && sort && !disableSort && source;

  return (
    <TableHeaderCell
      className={joinClass(className, headerClassName, `column-${source}`)}
      {...(active && sortable
        ? { "aria-sort": sort.order === "ASC" ? "ascending" : "descending" }
        : {})}
    >
      <HStack hAlign={hAlign[align]}>
        {sortable ? (
          <Button
            variant="ghost"
            size="sm"
            label={String(fieldLabel)}
            tooltip={translate("ra.sort.sort_by", {
              field: fieldLabel,
              field_lower_first:
                typeof fieldLabel === "string"
                  ? fieldLabel.charAt(0).toLowerCase() + fieldLabel.slice(1)
                  : undefined,
              order: translate(`ra.sort.${nextOrder}`),
              _: translate("ra.action.sort"),
            })}
            data-field={source}
            data-order={sortByOrder}
            onClick={handleSort}
            {...(active
              ? { endContent: <Icon icon={sort.order === "ASC" ? "arrowUp" : "arrowDown"} /> }
              : {})}
          />
        ) : (
          <Text>{title}</Text>
        )}
      </HStack>
    </TableHeaderCell>
  );
}

function DataCell(props: DataTableColumnProps) {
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
}

export const DataTable = Object.assign(DataTableImpl, { Col: DataTableColumn });
