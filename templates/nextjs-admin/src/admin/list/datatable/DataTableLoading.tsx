import { Card } from "@astryxdesign/core/Card";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@astryxdesign/core/Table";
import { useTimeout, type Identifier, type RaRecord } from "ra-core";
import { memo, type FC, type ReactNode } from "react";
import { Placeholder } from "../Placeholder";

export interface DataTableLoadingProps<RecordType extends RaRecord = RaRecord> {
  className?: string;
  expand?: ReactNode | FC<{ id: Identifier; record: RecordType; resource: string }>;
  hasBulkActions?: boolean;
  nbChildren: number;
  nbFakeLines?: number;
  size?: "small" | "medium";
}

const times = (count: number, fn: (key: number) => ReactNode) =>
  Array.from({ length: count }, (_, key) => fn(key));

/** 1초가 지나도 읽는 중이면 머리 한 줄과 nbFakeLines줄의 빈 칸을 보인다. */
export const DataTableLoading = memo(function DataTableLoading({
  className,
  expand,
  hasBulkActions,
  nbChildren,
  nbFakeLines = 5,
  size,
}: DataTableLoadingProps) {
  const oneSecondHasPassed = useTimeout(1000);
  if (!oneSecondHasPassed) return null;
  // 펼침·선택 칸은 비워 둔다. 쓸 수 없는 체크박스를 그리지 않는다.
  const extra = (expand ? 1 : 0) + (hasBulkActions ? 1 : 0);
  return (
    <Card variant="transparent" padding={0} className="RaDataTableBox">
      <Table
        {...(className ? { className } : {})}
        density={size === "medium" ? "balanced" : "compact"}
      >
        <TableHeader>
          <TableRow isHeaderRow>
            {times(extra, (key) => (
              <TableHeaderCell key={`extra${key}`} />
            ))}
            {times(nbChildren, (key) => (
              <TableHeaderCell key={key}>
                <Placeholder />
              </TableHeaderCell>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {times(nbFakeLines, (row) => (
            <TableRow key={row}>
              {times(extra, (key) => (
                <TableCell key={`extra${key}`} />
              ))}
              {times(nbChildren, (key) => (
                <TableCell key={key}>
                  <Placeholder />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
});
