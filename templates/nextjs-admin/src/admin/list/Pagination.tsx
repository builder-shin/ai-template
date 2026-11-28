import { Pagination as AstryxPagination } from "@astryxdesign/core/Pagination";
import { HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useListPaginationContext, useTranslate } from "ra-core";
import type { ReactNode } from "react";

export interface PaginationProps {
  className?: string;
  /** react-admin 5.15.7처럼 받기만 하고 쓰지 않는다(빈 화면은 DataTable이 맡는다). */
  limit?: ReactNode;
  /** MUI와 달리 숫자만 받는다(Astryx pageSizeOptions). */
  rowsPerPageOptions?: number[];
}

const defaultRowsPerPageOptions = [5, 10, 25, 50];

export function Pagination({
  className,
  limit: _limit,
  rowsPerPageOptions = defaultRowsPerPageOptions,
}: PaginationProps) {
  const { isPending, hasNextPage, page, perPage, total, setPage, setPerPage } =
    useListPaginationContext();
  const translate = useTranslate();
  if (isPending) return null;
  const totalPages = total != null ? Math.ceil(total / perPage) : undefined;
  // 쪽 값이 범위를 벗어나면 그리지 않는다(react-admin과 같다).
  if (total === 0 || page < 1 || (totalPages != null && page > totalPages)) return null;
  const offsetBegin = (page - 1) * perPage + 1;
  const offsetEnd = total != null ? Math.min(page * perPage, total) : page * perPage;
  // MUI TablePagination의 "1-10 / 12" 문구는 Astryx Pagination에 없어 옆에 따로 보인다.
  const range =
    total == null && hasNextPage
      ? translate("ra.navigation.partial_page_range_info", { offsetBegin, offsetEnd })
      : translate("ra.navigation.page_range_info", {
          offsetBegin,
          offsetEnd,
          total: total ?? offsetEnd,
        });
  return (
    <HStack className={className} gap={3} hAlign="end" vAlign="center" wrap="wrap">
      <Text>{range}</Text>
      <AstryxPagination
        page={page}
        pageSize={perPage}
        pageSizeOptions={rowsPerPageOptions}
        onChange={setPage}
        onPageSizeChange={setPerPage}
        {...(total != null ? { totalItems: total } : { hasMore: !!hasNextPage })}
      />
    </HStack>
  );
}
