// createReorderable은 패키지 루트에서만 나온다.
import { createReorderable } from "@astryxdesign/core";
import { List } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { usePreference } from "ra-core";
import type { ChangeEvent } from "react";
import { Button } from "../button/Button";
import { FieldToggle, FieldsOrderContext } from "./FieldToggle";

export interface SelectableField {
  index: string;
  source: string;
  label?: string;
}

export interface FieldsSelectorProps {
  name?: string;
  availableName?: string;
}

/** index1 필드를 index2 필드의 자리로 옮긴 목록(react-admin FieldsSelector handleMove). */
export function moveField(fields: SelectableField[], index1: string, index2: string) {
  const from = fields.findIndex((field) => String(field.index) === index1);
  const to = fields.findIndex((field) => String(field.index) === index2);
  if (from === -1 || to === -1) return null;
  return from > to
    ? [...fields.slice(0, to), fields[from]!, ...fields.slice(to, from), ...fields.slice(from + 1)]
    : [
        ...fields.slice(0, from),
        ...fields.slice(from + 1, to + 1),
        fields[from]!,
        ...fields.slice(to + 1),
      ];
}

/** preference의 필드 목록을 켜고 끄고 옮긴다. 결과는 `name` preference에 index 목록으로 남는다. */
export function FieldsSelector({
  name = "columns",
  availableName = "availableColumns",
}: FieldsSelectorProps) {
  const [availableFields, setAvailableFields] = usePreference<SelectableField[]>(availableName, []);
  const [omit] = usePreference<string[]>("omit", []);
  const [fields, setFields] = usePreference<string[]>(
    name,
    availableFields.filter((field) => !omit?.includes(field.source)).map((field) => field.index),
  );

  const handleToggle = (event: ChangeEvent<HTMLInputElement>) => {
    const target = event.target.name;
    setFields(
      event.target.checked
        ? availableFields
            .filter((field) => field.index === target || fields.includes(field.index))
            .map((field) => field.index)
        : fields.filter((index) => index !== target),
    );
  };

  const handleMove = (index1: string | number, index2: string | number | null) => {
    const moved = moveField(availableFields, String(index1), String(index2));
    if (!moved) return;
    setAvailableFields(moved);
    setFields(moved.filter((field) => fields.includes(field.index)).map((field) => field.index));
  };

  // 끌어 놓기와 손잡이 키보드 이동은 Astryx reorderable이다(G7). to는 옮긴 뒤의 자리다.
  const reorderable = createReorderable({
    onReorder: ({ key, to }) => {
      const target = availableFields[to]?.index;
      if (target != null && target !== String(key)) handleMove(String(key), target);
    },
  });

  return (
    <VStack gap={1}>
      <FieldsOrderContext.Provider value={availableFields.map((field) => field.index)}>
        <List density="compact" reorderable={reorderable}>
          {availableFields.map((field) => (
            <FieldToggle
              key={field.index}
              source={field.source}
              label={field.label}
              index={field.index}
              selected={fields.includes(field.index)}
              onToggle={handleToggle}
              onMove={handleMove}
            />
          ))}
        </List>
      </FieldsOrderContext.Provider>
      <HStack hAlign="between">
        <Button label="ra.configurable.inspector.hideAll" onClick={() => setFields([])} />
        <Button
          label="ra.configurable.inspector.showAll"
          onClick={() => setFields(availableFields.map((field) => field.index))}
        />
      </HStack>
    </VStack>
  );
}
