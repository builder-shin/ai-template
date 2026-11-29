import { DateTimeInput as AstryxDateTimeInput } from "@astryxdesign/core/DateTimeInput";
import { useInput } from "ra-core";
import type { CommonInputProps } from "./TextInput";
import { useInputParts } from "./useInputParts";

export type DateTimeInputProps = CommonInputProps & { placeholder?: string };

const pad = (value: number, size = 2) => String(value).padStart(size, "0");

// react-admin 5.15.7 DateTimeInput과 같다. 값은 시간대 없는 지역 시각 `YYYY-MM-DDTHH:mm`이다.
const convertDateToString = (value: Date) =>
  Number.isNaN(value.getDate())
    ? ""
    : `${pad(value.getFullYear(), 4)}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}` +
      `T${pad(value.getHours())}:${pad(value.getMinutes())}`;

const dateTimeRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

const formatDateTime = (value: string | Date | null | undefined) => {
  if (value == null || value === "") return "";
  if (value instanceof Date) return convertDateToString(value);
  if (dateTimeRegex.test(value)) return value;
  return convertDateToString(new Date(value));
};

export function DateTimeInput(props: DateTimeInputProps) {
  const { format = formatDateTime, placeholder } = props;
  const input = useInput({ ...props, format });
  const { field } = input;
  return (
    <AstryxDateTimeInput
      {...useInputParts(props, input)}
      {...(field.value ? { value: field.value } : {})}
      onChange={(value) => field.onChange(value ?? "")}
      // react-admin과 같이 바꿀 때가 아니라 입력을 떠날 때 touched가 된다.
      onBlur={field.onBlur}
      hasClear
      isDisabled={Boolean(props.disabled || props.readOnly)}
      {...(placeholder ? { placeholder } : {})}
    />
  );
}
