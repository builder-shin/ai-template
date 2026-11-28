import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { ListItem } from "@astryxdesign/core/List";
import { HStack } from "@astryxdesign/core/Stack";
import {
  useDataTableColumnFilterContext,
  useDataTableColumnRankContext,
  useDataTableStoreContext,
  useResourceContext,
  useStore,
  useTranslate,
  useTranslateLabel,
} from "ra-core";
import { createContext, useContext, useLayoutEffect } from "react";
import { moveLabel } from "../../core/moveLabel";
import type { DataTableColumnProps } from "./DataTableColumn";

/** ColumnsSelector가 항목에 주는 보이는 열 순서(rank 목록)와 옮기기. */
export const ColumnsMoveContext = createContext<{
  visible: number[];
  move: (from: number, to: number) => void;
  register: (rank: number) => () => void;
}>({ visible: [], move: () => {}, register: () => () => {} });

/** 열 선택기에 보일 이름. source도 문자열 label도 없는 열은 null이라 선택기에 없다. */
export function useColumnLabel() {
  const resource = useResourceContext();
  const translateLabel = useTranslateLabel();
  return ({ source, label }: DataTableColumnProps) =>
    !source && typeof label !== "string"
      ? null
      : String(
          translateLabel({
            ...(typeof label === "string" ? { label } : {}),
            ...(resource ? { resource } : {}),
            ...(source ? { source } : {}),
          }),
        );
}

const clean = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

export const labelMatchesFilter = (fieldLabel: string, columnFilter?: string) =>
  columnFilter ? clean(fieldLabel).includes(clean(columnFilter)) : true;

/** 열 하나의 표시 체크박스와 위·아래 버튼. 끌기 손잡이는 List reorderable이 붙인다. */
export function ColumnsSelectorItem(props: DataTableColumnProps) {
  const { source, label } = props;
  const { storeKey, defaultHiddenColumns } = useDataTableStoreContext();
  const [hiddenColumns, setHiddenColumns] = useStore<string[]>(storeKey, defaultHiddenColumns);
  const columnRank = useDataTableColumnRankContext();
  const columnFilter = useDataTableColumnFilterContext();
  const { visible, move, register } = useContext(ColumnsMoveContext);
  const translate = useTranslate();
  const fieldLabel = useColumnLabel()(props);
  const isShown =
    fieldLabel != null && columnRank != null && labelMatchesFilter(fieldLabel, columnFilter);
  useLayoutEffect(
    () => (isShown && columnRank != null ? register(columnRank) : undefined),
    [isShown, columnRank, register],
  );
  if (!isShown) return null;
  const sourceOrLabel = source || (label as string);
  const isColumnHidden = hiddenColumns.includes(sourceOrLabel);
  const index = visible.indexOf(columnRank);
  const moveTo = (to: number | undefined) => to != null && move(columnRank, to);

  return (
    <ListItem
      itemKey={columnRank}
      label={
        <CheckboxInput
          label={fieldLabel}
          value={!isColumnHidden}
          onChange={() =>
            setHiddenColumns(
              isColumnHidden
                ? hiddenColumns.filter((column) => column !== sourceOrLabel)
                : [...hiddenColumns, sourceOrLabel],
            )
          }
        />
      }
      endContent={
        <HStack gap={0.5}>
          <IconButton
            label={moveLabel(translate, "up", fieldLabel)}
            icon={<Icon icon="ra:up" />}
            variant="ghost"
            size="sm"
            isDisabled={index <= 0}
            onClick={() => moveTo(visible[index - 1])}
          />
          <IconButton
            label={moveLabel(translate, "down", fieldLabel)}
            icon={<Icon icon="ra:down" />}
            variant="ghost"
            size="sm"
            isDisabled={index === -1 || index >= visible.length - 1}
            onClick={() => moveTo(visible[index + 1])}
          />
        </HStack>
      }
    />
  );
}
