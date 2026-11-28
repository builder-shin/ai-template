import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { ListItem } from "@astryxdesign/core/List";
import { HStack } from "@astryxdesign/core/Stack";
import { useResourceContext, useTranslate, useTranslateLabel } from "ra-core";
import { createContext, useContext, type ChangeEvent, type ReactNode } from "react";
import { moveLabel } from "../core/moveLabel";

/** FieldsSelector가 항목에 주는 보이는 순서(index 목록). 위·아래 버튼의 이웃을 찾는다. */
export const FieldsOrderContext = createContext<string[]>([]);

export interface FieldToggleProps {
  selected: boolean;
  label: ReactNode;
  onToggle?: (event: ChangeEvent<HTMLInputElement>) => void;
  onMove?: (dragIndex: string | number, dropIndex: string | number | null) => void;
  source: string;
  index: number | string;
}

/** 필드 하나를 켜고 끄는 항목. 끌기 손잡이는 FieldsSelector의 List reorderable이 붙인다. */
export function FieldToggle({
  selected,
  label,
  onToggle,
  onMove,
  source,
  index,
}: FieldToggleProps) {
  const resource = useResourceContext();
  const translate = useTranslate();
  const translateLabel = useTranslateLabel();
  const order = useContext(FieldsOrderContext);
  const position = order.indexOf(String(index));
  const text = String(
    translateLabel({
      ...(label != null ? { label: label as string } : {}),
      ...(resource ? { resource } : {}),
      source,
    }),
  );
  const moveTo = (to: string | undefined) => to != null && onMove?.(index, to);

  return (
    <ListItem
      itemKey={String(index)}
      className="RaFieldToggle-root"
      label={
        <CheckboxInput
          label={text}
          value={selected}
          htmlName={String(index)}
          onChange={(_, event) => onToggle?.(event)}
        />
      }
      {...(onMove
        ? {
            endContent: (
              <HStack gap={0.5}>
                <IconButton
                  label={moveLabel(translate, "up", text)}
                  icon={<Icon icon="ra:up" />}
                  variant="ghost"
                  size="sm"
                  isDisabled={position <= 0}
                  onClick={() => moveTo(order[position - 1])}
                />
                <IconButton
                  label={moveLabel(translate, "down", text)}
                  icon={<Icon icon="ra:down" />}
                  variant="ghost"
                  size="sm"
                  isDisabled={position === -1 || position >= order.length - 1}
                  onClick={() => moveTo(order[position + 1])}
                />
              </HStack>
            ),
          }
        : {})}
    />
  );
}
