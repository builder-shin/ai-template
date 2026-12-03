import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Pagination as AstryxPagination } from "@astryxdesign/core/Pagination";
import { HStack } from "@astryxdesign/core/Stack";
import { useTranslate } from "ra-core";

export interface PaginationActionsProps {
  className?: string;
  /** 0부터 센다(MUI TablePagination과 같다). */
  page: number;
  rowsPerPage: number;
  count: number;
  /** Astryx Pagination은 이벤트를 주지 않아 event는 null이다. */
  onPageChange: (event: null, page: number) => void;
  size?: "sm" | "md";
}

/** 처음·이전·쪽 번호·다음·끝 버튼. 쪽 상태 문구와 쪽 크기 선택은 Pagination이 맡는다. */
export function PaginationActions({
  className,
  page,
  rowsPerPage,
  count,
  onPageChange,
  size = "sm",
}: PaginationActionsProps) {
  const translate = useTranslate();
  const nbPages = Math.ceil(count / rowsPerPage) || 1;
  if (nbPages === 1) return null;
  return (
    <HStack {...(className ? { className } : {})} gap={1} vAlign="center">
      <IconButton
        label={translate("app.navigation.first")}
        icon={<Icon icon="chevronsLeft" />}
        variant="ghost"
        size={size}
        isDisabled={page === 0}
        onClick={() => onPageChange(null, 0)}
      />
      <AstryxPagination
        page={page + 1}
        pageSize={rowsPerPage}
        totalItems={count}
        size={size}
        onChange={(next) => onPageChange(null, next - 1)}
      />
      <IconButton
        label={translate("app.navigation.last")}
        icon={<Icon icon="chevronsRight" />}
        variant="ghost"
        size={size}
        isDisabled={page === nbPages - 1}
        onClick={() => onPageChange(null, nbPages - 1)}
      />
    </HStack>
  );
}
