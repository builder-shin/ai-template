import { NumberInput as AstryxNumberInput } from "@astryxdesign/core/NumberInput";
import { useInput } from "ra-core";
import type { CommonInputProps } from "./TextInput";
import { useInputParts } from "./useInputParts";

export type NumberInputProps = CommonInputProps & {
  step?: string | number;
  min?: string | number;
  max?: string | number;
  placeholder?: string;
};

const convertNumberToString = (value: unknown) =>
  value == null || Number.isNaN(Number(value)) ? "" : String(value);

const toNumber = (value: string | number | undefined) =>
  value == null || value === "" || value === "any" ? undefined : Number(value);

export function NumberInput(props: NumberInputProps) {
  const {
    defaultValue = null,
    format = convertNumberToString,
    parse,
    step = "any",
    min,
    max,
    placeholder,
    ...rest
  } = props;
  // react-admin과 같이 format·parse는 useInput이 아니라 이 입력의 글자와 숫자 사이에 쓴다.
  const input = useInput({ ...rest, defaultValue });
  const { field } = input;
  const text = format(field.value) as string;
  return (
    <AstryxNumberInput
      {...useInputParts(props, input)}
      value={text === "" ? null : Number(text)}
      // 비우면(Astryx hasClear의 null) react-admin처럼 null을 낸다.
      onChange={(value: number | null) => field.onChange(parse ? parse(value) : value)}
      onBlur={() => field.onBlur()}
      hasClear
      htmlName={field.name}
      isDisabled={props.disabled ?? false}
      isReadOnly={props.readOnly ?? false}
      {...(placeholder ? { placeholder } : {})}
      step={toNumber(step) ?? 1}
      min={toNumber(min) ?? null}
      max={toNumber(max) ?? null}
    />
  );
}
