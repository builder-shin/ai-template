import type { ReactNode } from "react";
import type { FieldProps } from "./TextField";

export interface WrapperFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
> extends Omit<FieldProps<RecordType>, "source"> {
  source?: FieldProps<RecordType>["source"];
  children: ReactNode;
}

/** 자식만 그린다. label·sortBy는 표 머리가 읽는다. */
export function WrapperField<RecordType extends Record<string, unknown> = Record<string, unknown>>({
  children,
}: WrapperFieldProps<RecordType>) {
  return <>{children}</>;
}
WrapperField.displayName = "WrapperField";
