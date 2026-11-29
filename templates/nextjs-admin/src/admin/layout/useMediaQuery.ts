import { useCallback, useSyncExternalStore } from "react";

type Breakpoint = "xs" | "sm" | "md" | "lg" | "xl";

/** MUI 기본 breakpoints와 같은 값·쿼리다(D15). */
const values: Record<Breakpoint, number> = { xs: 0, sm: 600, md: 900, lg: 1200, xl: 1536 };
const keys = Object.keys(values) as Breakpoint[];
const width = (key: Breakpoint | number) => (typeof key === "number" ? key : values[key]);
const up = (key: Breakpoint | number) => `@media (min-width:${width(key)}px)`;
const down = (key: Breakpoint | number) => `@media (max-width:${width(key) - 0.05}px)`;
const between = (start: Breakpoint | number, end: Breakpoint | number) =>
  `@media (min-width:${width(start)}px) and (max-width:${width(end) - 0.05}px)`;
const only = (key: Breakpoint) => {
  const next = keys[keys.indexOf(key) + 1];
  return next ? between(key, next) : up(key);
};

export interface MediaQueryTheme {
  breakpoints: { up: typeof up; down: typeof down; between: typeof between; only: typeof only };
}

const theme: MediaQueryTheme = { breakpoints: { up, down, between, only } };

export interface UseMediaQueryOptions {
  noSsr?: boolean;
}

/** react-admin(MUI) useMediaQuery. 서버와 첫 hydration은 false다(noSsr면 바로 읽는다). */
export function useMediaQuery(
  queryInput: string | ((theme: MediaQueryTheme) => string),
  { noSsr = false }: UseMediaQueryOptions = {},
): boolean {
  const query = (typeof queryInput === "function" ? queryInput(theme) : queryInput).replace(
    /^@media( ?)/m,
    "",
  );
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  const read = () => window.matchMedia(query).matches;
  return useSyncExternalStore(subscribe, read, noSsr ? read : () => false);
}
