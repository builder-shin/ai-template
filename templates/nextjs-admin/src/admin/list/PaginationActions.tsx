import { Pagination as AstryxPagination } from "@astryxdesign/core/Pagination";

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

/** 쪽 번호 버튼. 범위 문구와 쪽 크기 선택은 Pagination이 맡는다. */
export function PaginationActions({
  className,
  page,
  rowsPerPage,
  count,
  onPageChange,
  size = "sm",
}: PaginationActionsProps) {
  const nbPages = Math.ceil(count / rowsPerPage) || 1;
  if (nbPages === 1) return null;
  return (
    <AstryxPagination
      {...(className ? { className } : {})}
      page={page + 1}
      pageSize={rowsPerPage}
      totalItems={count}
      size={size}
      onChange={(next) => onPageChange(null, next - 1)}
    />
  );
}
