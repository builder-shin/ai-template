import { Text } from "@astryxdesign/core/Text";
import { useRecordContext } from "ra-core";
import type { ReactNode } from "react";
import type { FieldProps } from "./TextField";

export interface FunctionFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
> extends Omit<FieldProps<RecordType>, "source"> {
  source?: string;
  render: (record: RecordType, source?: string) => ReactNode;
}

export function FunctionField<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: FunctionFieldProps<RecordType>,
) {
  const { className, source = "", render } = props;
  const record = useRecordContext(props) as RecordType | undefined;
  return record ? <Text className={className ?? ""}>{render(record, source)}</Text> : null;
}
