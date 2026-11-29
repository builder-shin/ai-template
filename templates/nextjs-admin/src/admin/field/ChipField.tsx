import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { genericMemo, useFieldValue, useTranslate } from "ra-core";
import type { FieldProps } from "./TextField";

export type ChipFieldProps<RecordType extends Record<string, unknown> = Record<string, unknown>> =
  FieldProps<RecordType>;

function ChipFieldImpl<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: ChipFieldProps<RecordType>,
) {
  const { className, emptyText } = props;
  const value = useFieldValue(props);
  const translate = useTranslate();
  if (value == null || value === "") {
    return emptyText ? (
      <Text className={className ?? ""}>{translate(emptyText, { _: emptyText })}</Text>
    ) : null;
  }
  return <Token label={String(value)} size="sm" className={className ?? ""} />;
}

export const ChipField = genericMemo(ChipFieldImpl);
