import { Pagination as AstryxPagination } from "@astryxdesign/core/Pagination";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useListPaginationContext, useTranslate } from "ra-core";
import type { ComponentType, ReactNode } from "react";
import { PaginationActions, type PaginationActionsProps } from "./PaginationActions";

export interface PaginationProps {
  /** 쪽 버튼 부품. 기본은 PaginationActions이고, 총수를 모르면 이전·다음 버튼이다. */
  actions?: ComponentType<PaginationActionsProps>;
  className?: string;
  /** react-admin 5.15.7처럼 받기만 하고 쓰지 않는다(빈 화면은 DataTable이 맡는다). */
  limit?: ReactNode;
  /** MUI와 달리 숫자만 받는다. */
  rowsPerPageOptions?: number[];
}

const defaultRowsPerPageOptions = [5, 10, 25, 50];

export function Pagination({
  actions: Actions,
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
  const handlePageChange = (_event: unknown, next: number) => {
    if (next < 0 || (totalPages && next > totalPages - 1)) {
      throw new Error(translate("ra.navigation.page_out_of_boundaries", { page: next + 1 }));
    }
    setPage(next + 1);
  };
  const offsetEnd = total != null ? Math.min(page * perPage, total) : page * perPage;
  // 총수를 알면 "n / m 페이지", 모르면 react-admin의 부분 범위 문구다.
  const status =
    totalPages != null
      ? translate("app.navigation.page_of", { page, pages: totalPages })
      : translate(
          hasNextPage ? "ra.navigation.partial_page_range_info" : "ra.navigation.page_range_info",
          { offsetBegin: (page - 1) * perPage + 1, offsetEnd, total: offsetEnd },
        );
  const rowsLabel = translate("ra.navigation.page_rows_per_page");
  const ActionsComponent = Actions ?? (total != null ? PaginationActions : undefined);
  const hasSelector = rowsPerPageOptions.length > 1;
  return (
    <HStack
      className={className}
      gap={3}
      hAlign={hasSelector ? "between" : "end"}
      vAlign="center"
      wrap="wrap"
    >
      {hasSelector && (
        <HStack gap={1} vAlign="center">
          {/* 보이는 글은 장식이고 접근 이름은 Selector 라벨 하나다(두 번 읽히지 않게). */}
          <Text aria-hidden>{rowsLabel}</Text>
          <Selector
            label={rowsLabel}
            isLabelHidden
            size="sm"
            options={rowsPerPageOptions.map(String)}
            value={String(perPage)}
            onChange={(value) => value && setPerPage(Number(value))}
          />
        </HStack>
      )}
      <HStack gap={3} vAlign="center">
        <Text>{status}</Text>
        {ActionsComponent ? (
          <ActionsComponent
            page={page - 1}
            rowsPerPage={perPage}
            count={total ?? -1}
            onPageChange={handlePageChange}
          />
        ) : (
          // 총수를 모르면 MUI 기본 동작처럼 이전·다음만 둔다.
          <AstryxPagination
            page={page}
            pageSize={perPage}
            size="sm"
            variant="none"
            hasMore={!!hasNextPage}
            onChange={setPage}
          />
        )}
      </HStack>
    </HStack>
  );
}
