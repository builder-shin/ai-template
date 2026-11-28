import { TimeInput as AstryxTimeInput } from "@astryxdesign/core/TimeInput";
import { useInput } from "ra-core";
import type { CommonInputProps } from "./TextInput";
import { useInputParts } from "./useInputParts";

export type TimeInputProps = CommonInputProps & { placeholder?: string };

const pad = (value: number) => String(value).padStart(2, "0");

// react-admin 5.15.7 TimeInput과 같다. 보이는 값은 `HH:mm`이고, 기본 parse는 오늘 날짜의 그 시각 Date다.
const parseTime = (value: string) => {
  if (!value) return null;
  const [hours, minutes] = value.split(":").map((part) => parseInt(part));
  const today = new Date();
  today.setHours(hours ?? 0);
  today.setMinutes(minutes ?? 0);
  return today;
};

const convertDateToString = (value: Date) =>
  Number.isNaN(value.getDate()) ? "" : `${pad(value.getHours())}:${pad(value.getMinutes())}`;

const timeRegex = /^\d{2}:\d{2}$/;

const formatTime = (value: string | Date | null | undefined) => {
  if (value == null || value === "") return "";
  if (value instanceof Date) return convertDateToString(value);
  if (timeRegex.test(value)) return value;
  return convertDateToString(new Date(value));
};

export function TimeInput(props: TimeInputProps) {
  const { format = formatTime, parse = parseTime, placeholder } = props;
  const input = useInput({ ...props, format, parse });
  const { field } = input;
  return (
    <AstryxTimeInput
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
