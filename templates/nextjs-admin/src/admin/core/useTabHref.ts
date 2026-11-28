import { useLocation, useSplatPathBase } from "ra-core";

/** 위치와 맞춘 탭의 주소. 첫 탭(빈 값)은 뿌리 경로이고, 검색어는 지킨다. */
export function useTabHref(value: string | number | undefined) {
  const location = useLocation();
  const splatPathBase = useSplatPathBase();
  const pathname = value == null || value === "" ? splatPathBase : `${splatPathBase}/${value}`;
  return `${pathname}${location.search}`;
}

/** react-admin처럼 문자열·숫자 count는 이름 뒤에 `(count)`로 붙인다. */
export const tabLabel = (label: string, count: unknown) =>
  typeof count === "string" || typeof count === "number" ? `${label} (${count})` : label;
