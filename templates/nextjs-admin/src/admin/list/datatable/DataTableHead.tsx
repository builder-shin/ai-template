import { TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import {
  useDataTableCallbacksContext,
  useDataTableConfigContext,
  useDataTableDataContext,
  useExpandAll,
  useResourceContext,
  type Identifier,
} from "ra-core";
import { memo, type ReactNode } from "react";
import { ExpandRowButton } from "./ExpandRowButton";
import { SelectPageCheckbox } from "./SelectPageCheckbox";

export interface DataTableHeadProps {
  children?: ReactNode;
  className?: string;
  size?: "medium" | "small";
}

// react-admin ExpandAllButton(공개 이름이 아니다). 한 행이라도 펼쳤으면 닫기다.
function ExpandAllButton({ ids }: { ids: Identifier[] }) {
  const resource = useResourceContext();
  const [expanded, toggleExpanded] = useExpandAll(resource ?? "", ids);
  if (!resource) return null;
  return <ExpandRowButton expanded={expanded} onClick={toggleExpanded} />;
}

export const DataTableHead = memo(function DataTableHead({
  children,
  className,
}: DataTableHeadProps) {
  const { expand, expandSingle, hasBulkActions = false } = useDataTableConfigContext();
  const data = useDataTableDataContext();
  const { handleToggleItem } = useDataTableCallbacksContext();
  return (
    <TableHeader {...(className ? { className } : {})}>
      <TableRow isHeaderRow>
        {!!expand && (
          <TableHeaderCell>
            {!expandSingle && data ? (
              <ExpandAllButton ids={data.map((record) => record.id)} />
            ) : null}
          </TableHeaderCell>
        )}
        {hasBulkActions && handleToggleItem && (
          <TableHeaderCell>
            <SelectPageCheckbox />
          </TableHeaderCell>
        )}
        {children}
      </TableRow>
    </TableHeader>
  );
});
