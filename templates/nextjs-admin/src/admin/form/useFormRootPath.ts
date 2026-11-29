import { useLocation, useMatchPath } from "ra-core";

/** 폼이 있는 경로의 뿌리(`/posts/create`, `/posts/1`). 탭 경로와 저장 전 경고가 쓴다. */
export function useFormRootPath() {
  const location = useLocation();
  const matchPath = useMatchPath();
  const createMatch = matchPath(":resource/create/*", location.pathname);
  if (createMatch) return createMatch.pathnameBase;
  const editMatch = matchPath(":resource/:id/*", location.pathname);
  return editMatch ? editMatch.pathnameBase : "";
}
