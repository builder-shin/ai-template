import { ArrayFieldBase, type ArrayFieldBaseProps } from "ra-core";
import type { FieldProps } from "./TextField";

export interface ArrayFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
>
  extends ArrayFieldBaseProps<RecordType>, FieldProps<RecordType> {}

/** 레코드의 배열 값을 목록 문맥으로 자식(DataTable·SingleFieldList 등)에 준다. */
export function ArrayField<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: ArrayFieldProps<RecordType>,
) {
  return <ArrayFieldBase<RecordType> {...props} />;
}
