import { FieldLabel } from "@astryxdesign/core/Field";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import {
  useRecordContext,
  useResourceContext,
  useTranslate,
  useTranslateLabel,
  type ExtractRecordPaths,
  type HintedString,
} from "ra-core";
import { createElement, useId, type ElementType, type ReactNode } from "react";
import { TextField } from "./TextField";

export interface RecordFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
> {
  children?: ReactNode;
  className?: string;
  empty?: ReactNode;
  field?: ElementType;
  label?: ReactNode;
  render?: (record: RecordType) => ReactNode;
  source?: HintedString<ExtractRecordPaths<RecordType>>;
  record?: RecordType;
  variant?: "default" | "inline";
}

export function RecordField<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: RecordFieldProps<RecordType>,
) {
  const { children, className, empty, field, label, render, source, variant } = props;
  const resource = useResourceContext();
  const record = useRecordContext(props) as RecordType | undefined;
  const translate = useTranslate();
  const translateLabel = useTranslateLabel();
  const id = useId();
  if (!source && !label) return null;
  const title =
    label !== "" && label !== false
      ? translateLabel({
          label,
          ...(source ? { source } : {}),
          ...(resource ? { resource } : {}),
        })
      : null;
  const emptyText = empty as string;
  const Stack = variant === "inline" ? HStack : VStack;
  return (
    <Stack gap={variant === "inline" ? 2 : 0.5} className={className ?? ""}>
      {typeof title === "string" ? <FieldLabel label={title} inputID={id} isGroupLabel /> : title}
      {children ??
        (render ? (
          record && (
            <Text>
              {render(record) ||
                (typeof empty === "string" ? translate(empty, { _: empty }) : empty)}
            </Text>
          )
        ) : field ? (
          createElement(field, { source, emptyText })
        ) : source ? (
          <TextField source={source} emptyText={emptyText} {...(resource ? { resource } : {})} />
        ) : null)}
    </Stack>
  );
}
