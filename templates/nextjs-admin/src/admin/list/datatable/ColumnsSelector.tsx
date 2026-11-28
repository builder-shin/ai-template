import { List } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
// createReorderable은 패키지 루트에서만 나온다.
import { createReorderable } from "@astryxdesign/core";
import {
  DataTableColumnFilterContext,
  DataTableColumnRankContext,
  useDataTableStoreContext,
  useStore,
  useTranslate,
} from "ra-core";
import { Children, useCallback, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "../../button/Button";
import { ColumnsMoveContext } from "./ColumnsSelectorItem";

// ColumnsButton의 Popover 안 자리를 storeKey로 찾는다. react-admin은 id로 0.5초 동안 찾지만,
// Astryx Popover는 처음 열 때 내용을 그리므로 자리가 생기는 순간을 구독한다.
const containers = new Map<string, HTMLElement>();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

const notify = () => listeners.forEach((listener) => listener());

/** 자리를 등록하고, 그 자리만 지우는 정리 함수를 돌려준다(같은 storeKey의 다른 버튼 자리는 두다). */
export function setColumnsSelectorContainer(storeKey: string, element: HTMLElement) {
  containers.set(storeKey, element);
  notify();
  return () => {
    if (containers.get(storeKey) !== element) return;
    containers.delete(storeKey);
    notify();
  };
}

const padRanks = (ranks: number[], length: number) =>
  ranks.concat(Array.from({ length: length - ranks.length }, (_, i) => ranks.length + i));

/** index1 열을 index2 열의 자리로 옮긴 순서(react-admin ColumnsSelectorItem handleMove). 못 찾으면 undefined다. */
export function moveRank(columnRanks: number[] | undefined, index1: number, index2: number) {
  const max = Math.max(index1, index2);
  const ranks = padRanks(columnRanks ?? [], Math.max(max + 1, columnRanks?.length ?? 0));
  const from = ranks.indexOf(index1);
  const to = ranks.indexOf(index2);
  if (from === -1 || to === -1) return undefined;
  return from > to
    ? [...ranks.slice(0, to), ranks[from]!, ...ranks.slice(to, from), ...ranks.slice(from + 1)]
    : [
        ...ranks.slice(0, from),
        ...ranks.slice(from + 1, to + 1),
        ranks[from]!,
        ...ranks.slice(to + 1),
      ];
}

export interface ColumnsSelectorProps {
  children?: ReactNode;
}

/** DataTable이 열 자식을 ColumnsButton의 Popover로 보내 표시·순서 항목으로 그린다. */
export function ColumnsSelector({ children }: ColumnsSelectorProps) {
  const translate = useTranslate();
  const { storeKey, defaultHiddenColumns } = useDataTableStoreContext();
  const [columnRanks, setColumnRanks] = useStore<number[] | undefined>(`${storeKey}_columnRanks`);
  const [, setHiddenColumns] = useStore<string[]>(storeKey, defaultHiddenColumns);
  const container = useSyncExternalStore(
    subscribe,
    () => containers.get(storeKey) ?? null,
    () => null,
  );
  const [columnFilter, setColumnFilter] = useState("");
  // 실제로 그린 항목이 자기 순위를 알린다. 열을 감싼 부품도 안쪽 열의 이름으로 그려지므로 그대로 센다.
  const [rendered, setRendered] = useState<ReadonlySet<number>>(() => new Set());
  const register = useCallback((rank: number) => {
    setRendered((previous) => new Set(previous).add(rank));
    return () =>
      setRendered((previous) => {
        const next = new Set(previous);
        next.delete(rank);
        return next;
      });
  }, []);

  const childrenArray = Children.toArray(children);
  const paddedColumnRanks = padRanks(columnRanks ?? [], childrenArray.length);
  // 그려진 항목만 옮길 자리로 센다(이름 없는 열·검색에 걸러진 열은 빠진다).
  const visible = paddedColumnRanks.filter((position) => rendered.has(position));
  const move = (from: number, to: number) => {
    // react-admin처럼 순위를 못 찾으면 아무것도 쓰지 않는다.
    const next = moveRank(columnRanks, from, to);
    if (next) setColumnRanks(next);
  };
  // 끌어 놓기와 손잡이 키보드 이동은 Astryx reorderable이다. to는 옮긴 뒤 보이는 순서의 자리다.
  // Astryx는 마지막에 만든 객체의 onReorder를 부르므로 그릴 때마다 만들어도 된다.
  const reorderable = createReorderable({
    onReorder: ({ key, to }) => {
      const target = visible[to];
      if (target != null && target !== Number(key)) move(Number(key), target);
    },
  });

  if (!container) return null;
  return createPortal(
    <VStack gap={1} padding={1}>
      {childrenArray.length > 5 ? (
        <TextInput
          label={translate("ra.action.search_columns", { _: "Search columns" })}
          isLabelHidden
          placeholder={translate("ra.action.search_columns", { _: "Search columns" })}
          value={columnFilter}
          onChange={setColumnFilter}
          startIcon="search"
          size="sm"
          hasClear
          hasAutoFocus
        />
      ) : null}
      <ColumnsMoveContext.Provider value={{ visible, move, register }}>
        <List density="compact" reorderable={reorderable}>
          {paddedColumnRanks.map((position) => (
            <DataTableColumnRankContext.Provider value={position} key={position}>
              <DataTableColumnFilterContext.Provider value={columnFilter}>
                {childrenArray[position]}
              </DataTableColumnFilterContext.Provider>
            </DataTableColumnRankContext.Provider>
          ))}
        </List>
      </ColumnsMoveContext.Provider>
      <HStack hAlign="center" className="columns-selector-actions">
        <Button
          label="ra.action.reset"
          onClick={() => {
            setColumnRanks(undefined);
            setHiddenColumns(defaultHiddenColumns);
          }}
        />
      </HStack>
    </VStack>,
    container,
  );
}
