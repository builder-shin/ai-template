import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack } from "@astryxdesign/core/Stack";
import { TableHeaderCell } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import {
  useDataTableCallbacksContext,
  useDataTableSortContext,
  useResourceContext,
  useTranslate,
  useTranslateLabel,
} from "ra-core";
import { isValidElement, memo } from "react";
import { hAlign, joinClass, useIsColumnHidden } from "./DataTableCell";
import type { DataTableColumnProps } from "./DataTableColumn";

const oppositeOrder = { ASC: "DESC", DESC: "ASC" } as const;

/** sortBy는 DataTable.Col의 prop이 아니다. Datagrid가 필드의 sortBy를 넘길 때만 쓴다(D14). */
export type DataTableHeadCellProps = DataTableColumnProps & { sortBy?: string };

export const DataTableHeadCell = memo(function DataTableHeadCell(props: DataTableHeadCellProps) {
  const {
    align = "left",
    className,
    disableSort = false,
    headerClassName,
    label,
    sortBy,
    sortByOrder = "ASC",
    source,
  } = props;
  const sortField = sortBy || source;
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
  const active = sort?.field === sortField;
  const nextOrder = sort && active ? oppositeOrder[sort.order] : sortByOrder;
  const sortable = handleSort && sort && !disableSort && sortField;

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
            // 글자를 셀 내용과 맞추려고 버튼 안쪽 여백만큼 바깥으로 당긴다(admin.css).
            className={`RaDataTableHeadCell-sort RaDataTableHeadCell-sort-${align}`}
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
            data-field={sortField}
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
});
