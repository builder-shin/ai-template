import { HStack } from "@astryxdesign/core/Stack";
import { Token } from "@astryxdesign/core/Token";
import { useFieldValue } from "ra-core";
import type { FieldProps } from "./TextField";

export type TextArrayFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
> = FieldProps<RecordType>;

export function TextArrayField<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
>(props: TextArrayFieldProps<RecordType>) {
  const { className, emptyText } = props;
  const data: unknown[] = useFieldValue(props) || [];
  return (
    <HStack gap={1} wrap="wrap" className={className ?? ""}>
      {data.length === 0
        ? emptyText
        : data.map((item, index) => <Token key={index} label={String(item)} size="sm" />)}
    </HStack>
  );
}
