import { Selector } from "@astryxdesign/core/Selector";
import { useInput, useTranslate } from "ra-core";
import type { CommonInputProps } from "./TextInput";
import { useInputParts } from "./useInputParts";

export type NullableBooleanInputProps = CommonInputProps & {
  nullLabel?: string;
  falseLabel?: string;
  trueLabel?: string;
};

const getBooleanFromString = (value: string): boolean | null => {
  if (value === "true") return true;
  if (value === "false") return false;
  return null;
};

const getStringFromBoolean = (value?: boolean | null): string => {
  if (value === true) return "true";
  if (value === false) return "false";
  return "";
};

export function NullableBooleanInput(props: NullableBooleanInputProps) {
  const {
    format = getStringFromBoolean,
    parse = getBooleanFromString,
    nullLabel = "ra.boolean.null",
    falseLabel = "ra.boolean.false",
    trueLabel = "ra.boolean.true",
    disabled,
    readOnly,
  } = props;
  const translate = useTranslate();
  const input = useInput({ ...props, format, parse });
  const { field } = input;
  const options = [
    { value: "", label: translate(nullLabel) },
    { value: "false", label: translate(falseLabel) },
    { value: "true", label: translate(trueLabel) },
  ];
  return (
    <Selector
      {...useInputParts(props, input)}
      options={options}
      value={String(field.value ?? "")}
      onChange={(value: string | null) => field.onChange(value ?? "")}
      onBlur={() => field.onBlur()}
      htmlName={field.name}
      isDisabled={disabled ?? false}
      isReadOnly={readOnly ?? false}
    />
  );
}
