import { Text } from "@astryxdesign/core/Text";
import {
  genericMemo,
  useFieldValue,
  useTranslate,
  type BaseFieldProps,
  type ExtractRecordPaths,
  type HintedString,
} from "ra-core";
import type { ReactNode } from "react";

/** react-admin FieldProps에서 MUI 표 전용 값(cellClassName·headerClassName·fullWidth)을 뺀 공통 필드 props. */
export interface FieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
> extends BaseFieldProps<RecordType> {
  className?: string;
  label?: ReactNode;
  sortable?: boolean;
  emptyText?: string;
  sortBy?: HintedString<ExtractRecordPaths<RecordType>>;
  sortByOrder?: "ASC" | "DESC";
  textAlign?: "inherit" | "left" | "center" | "right" | "justify";
}

export type TextFieldProps<RecordType extends Record<string, unknown> = Record<string, unknown>> =
  FieldProps<RecordType>;

function TextFieldImpl<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: TextFieldProps<RecordType>,
) {
  const { className, emptyText } = props;
  const translate = useTranslate();
  const value = useFieldValue(props);
  return (
    <Text className={className ?? ""}>
      {value != null && typeof value !== "string"
        ? value.toString()
        : value || (emptyText ? translate(emptyText, { _: emptyText }) : null)}
    </Text>
  );
}

export const TextField = genericMemo(TextFieldImpl);
