import { TableCell, TableRow } from "@astryxdesign/core/Table";
import {
  useDataTableCallbacksContext,
  useDataTableConfigContext,
  useExpanded,
  useGetPathForRecordCallback,
  useNavigate,
  useRecordContext,
  useResourceContext,
} from "ra-core";
import {
  Children,
  createElement,
  isValidElement,
  memo,
  type FunctionComponent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { ExpandRowButton } from "./ExpandRowButton";
import { SelectRowCheckbox } from "./SelectRowCheckbox";

export interface DataTableRowProps {
  children?: ReactNode;
  className?: string;
}

export const DataTableRow = memo(function DataTableRow({ children, className }: DataTableRowProps) {
  const { expand, expandSingle, hasBulkActions = false } = useDataTableConfigContext();
  const { handleToggleItem, isRowExpandable, isRowSelectable, rowClick } =
    useDataTableCallbacksContext();
  const record = useRecordContext();
  const resource = useResourceContext();
  const navigate = useNavigate();
  const getPathForRecord = useGetPathForRecordCallback();
  if (!record || !resource) {
    throw new Error("DataTableRow can only be used within a RecordContext and a ResourceContext");
  }
  const expandable = !!expand && (!isRowExpandable || isRowExpandable(record));
  // 훅 순서를 지키려고 펼칠 수 없는 행도 부른다.
  const [expanded, toggleExpanded] = useExpanded(resource, record.id, expandSingle);
  const expandContentId = `${resource}-${record.id}-expand`;
  // 펼친 칸은 펼침·선택 칸과 null이 아닌 열 모두에 걸친다.
  const nbColumns = 1 + (hasBulkActions ? 1 : 0) + Children.toArray(children).length;

  const handleToggleExpand = (event: MouseEvent) => {
    toggleExpanded();
    event.stopPropagation();
  };

  const handleClick = async (event: MouseEvent) => {
    // 칸 안의 확인 대화상자·메뉴 클릭은 행 클릭이 아니다(React 이벤트는 대화상자에서도 행으로 번진다).
    if ((event.target as Element).closest("dialog, [role=menu]")) return;
    const link = await (typeof rowClick === "function"
      ? rowClick(record.id, resource, record)
      : rowClick);
    if (link === "expand") return handleToggleExpand(event);
    if (link === "toggleSelection") {
      if (!isRowSelectable || isRowSelectable(record)) handleToggleItem?.(record.id, event);
      return;
    }
    const path = await getPathForRecord({
      record,
      resource,
      ...(link === undefined ? {} : { link }),
    });
    if (path === false || path == null) return;
    navigate(path, { state: { _scrollToTop: true } });
  };

  return (
    <>
      <TableRow {...(className ? { className } : {})} onClick={(event) => void handleClick(event)}>
        {!!expand && (
          <TableCell>
            {expandable && (
              <ExpandRowButton
                expanded={expanded}
                onClick={handleToggleExpand}
                expandContentId={expandContentId}
              />
            )}
          </TableCell>
        )}
        {hasBulkActions && handleToggleItem && (
          <TableCell>
            <SelectRowCheckbox />
          </TableCell>
        )}
        {children}
      </TableRow>
      {expandable && (
        <TableRow id={expandContentId} hidden={!expanded}>
          <TableCell colSpan={nbColumns}>
            {expanded &&
              (isValidElement(expand) ? expand : createElement(expand as FunctionComponent))}
          </TableCell>
        </TableRow>
      )}
    </>
  );
});
