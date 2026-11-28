import { DateInput as AstryxDateInput } from "@astryxdesign/core/DateInput";
import { useInput } from "ra-core";
import type { CommonInputProps } from "./TextInput";
import { useInputParts } from "./useInputParts";

export type DateInputProps = CommonInputProps & { placeholder?: string };

const pad = (value: number, size = 2) => String(value).padStart(size, "0");

// react-admin 5.15.7 DateInput과 같다. Date·타임스탬프·ISO 문자열은 지역 시간의 날짜로 바꾼다.
const convertDateToString = (value: Date) =>
  Number.isNaN(value.getDate())
    ? ""
    : `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const defaultFormat = (value: string | Date | number | null | undefined) => {
  if (value == null || value === "") return null;
  if (value instanceof Date) return convertDateToString(value);
  if (typeof value === "string" && dateRegex.test(value)) return value;
  return convertDateToString(new Date(value));
};

export function DateInput(props: DateInputProps) {
  const { format = defaultFormat, placeholder } = props;
  const input = useInput({ ...props, format });
  const { field } = input;
  return (
    <AstryxDateInput
      {...useInputParts(props, input)}
      {...(field.value ? { value: field.value } : {})}
      // 비우면 ""를 내고 ra-core 기본 parse가 null로 바꾼다(react-admin과 같다).
      onChange={(value) => field.onChange(value ?? "")}
      // react-admin과 같이 바꿀 때가 아니라 입력을 떠날 때 touched가 된다.
      onBlur={field.onBlur}
      hasClear
      isDisabled={Boolean(props.disabled || props.readOnly)}
      {...(placeholder ? { placeholder } : {})}
    />
  );
}
