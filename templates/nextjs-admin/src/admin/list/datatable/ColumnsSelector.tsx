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
import { Children, isValidElement, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "../../button/Button";
import type { DataTableColumnProps } from "./DataTableColumn";
import { ColumnsMoveContext, labelMatchesFilter, useColumnLabel } from "./ColumnsSelectorItem";

// ColumnsButton의 Popover 안 자리를 storeKey로 찾는다. react-admin은 id로 0.5초 동안 찾지만,
// Astryx Popover는 처음 열 때 내용을 그리므로 자리가 생기는 순간을 구독한다.
const containers = new Map<string, HTMLElement>();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export function setColumnsSelectorContainer(storeKey: string, element: HTMLElement | null) {
  if (element) containers.set(storeKey, element);
  else if (containers.get(storeKey)) containers.delete(storeKey);
  listeners.forEach((listener) => listener());
}

const padRanks = (ranks: number[], length: number) =>
  ranks.concat(Array.from({ length: length - ranks.length }, (_, i) => ranks.length + i));

/** index1 열을 index2 열의 자리로 옮긴 순서(react-admin ColumnsSelectorItem handleMove). */
export function moveRank(columnRanks: number[] | undefined, index1: number, index2: number) {
  const max = Math.max(index1, index2);
  const ranks = padRanks(columnRanks ?? [], Math.max(max + 1, columnRanks?.length ?? 0));
  const from = ranks.indexOf(index1);
  const to = ranks.indexOf(index2);
  if (from === -1 || to === -1) return ranks;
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
  const columnLabel = useColumnLabel();

  const childrenArray = Children.toArray(children);
  const paddedColumnRanks = padRanks(columnRanks ?? [], childrenArray.length);
  // 항목이 그려지는 열만 옮길 자리로 센다(이름 없는 열·검색에 걸러진 열은 빠진다).
  const visible = paddedColumnRanks.filter((position) => {
    const child = childrenArray[position];
    const fieldLabel = isValidElement<DataTableColumnProps>(child)
      ? columnLabel(child.props)
      : null;
    return fieldLabel != null && labelMatchesFilter(fieldLabel, columnFilter);
  });
  const move = (from: number, to: number) => setColumnRanks(moveRank(columnRanks, from, to));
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
      <ColumnsMoveContext.Provider value={{ visible, move }}>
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
