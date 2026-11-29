// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { useMediaQuery } from "..";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** 쿼리마다 결과를 바꿀 수 있는 matchMedia */
function stubMatchMedia(initial: Record<string, boolean>) {
  const state = { ...initial };
  const listeners = new Map<string, Set<() => void>>();
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query: string) =>
      ({
        get matches() {
          return state[query] ?? false;
        },
        media: query,
        addEventListener: (_: string, listener: () => void) => {
          if (!listeners.has(query)) listeners.set(query, new Set());
          listeners.get(query)!.add(listener);
        },
        removeEventListener: (_: string, listener: () => void) =>
          listeners.get(query)?.delete(listener),
      }) as unknown as MediaQueryList,
  );
  return (query: string, matches: boolean) => {
    state[query] = matches;
    for (const listener of listeners.get(query) ?? []) listener();
  };
}

function Probe() {
  const wide = useMediaQuery("(min-width:600px)");
  const small = useMediaQuery((theme) => theme.breakpoints.down("sm"));
  return <p>{`wide:${String(wide)} small:${String(small)}`}</p>;
}

it('useMediaQuery는 문자열과 theme.breakpoints.down("sm") 쿼리에 matchMedia 결과를 돌려주고 바뀌면 다시 그린다', () => {
  const change = stubMatchMedia({ "(min-width:600px)": true });
  render(<Probe />);

  // MUI와 같은 쿼리다(sm 600에서 0.05를 뺀다).
  expect(window.matchMedia).toHaveBeenCalledWith("(max-width:599.95px)");
  expect(screen.getByText("wide:true small:false")).toBeTruthy();

  act(() => {
    change("(min-width:600px)", false);
    change("(max-width:599.95px)", true);
  });
  expect(screen.getByText("wide:false small:true")).toBeTruthy();
});
