import { TextArea } from "@astryxdesign/core/TextArea";
import type { TextInputProps as AstryxTextInputProps } from "@astryxdesign/core/TextInput";
import { useInput, type InputProps } from "ra-core";
import { ResettableTextField } from "./ResettableTextField";
import { useInputParts } from "./useInputParts";

/** react-admin CommonInputProps에서 MUI 전용(variant·margin·fullWidth·표 셀 class)을 뺀 공통 입력 props. */
export type CommonInputProps = InputProps & {
  className?: string;
  disabled?: boolean;
  readOnly?: boolean;
};

export type TextInputProps = Omit<CommonInputProps, "type"> & {
  multiline?: boolean;
  type?: AstryxTextInputProps["type"];
  resettable?: boolean;
  minRows?: number;
  rows?: number;
  placeholder?: string;
  /** react-admin(MUI TextField)과 같이 네이티브 autocomplete·autofocus로 넘긴다. */
  autoComplete?: string;
  autoFocus?: boolean;
  /** Astryx 전용: 입력 앞 아이콘(MUI InputProps.startAdornment 자리). */
  startIcon?: AstryxTextInputProps["startIcon"];
};

export function TextInput(props: TextInputProps) {
  const {
    multiline = false,
    type = "text",
    resettable,
    minRows,
    rows,
    placeholder,
    startIcon,
    autoComplete,
    autoFocus,
    disabled,
    readOnly,
  } = props;
  // 입력 전용 props도 함께 넘긴다. useInput은 모르는 값을 무시한다(react-admin과 같다).
  const input = useInput({ ...props, type: "text" });
  const { field } = input;
  const common = {
    ...useInputParts(props, input),
    value: field.value == null ? "" : String(field.value),
    onChange: (value: string) => field.onChange(value),
    onBlur: () => field.onBlur(),
    htmlName: field.name,
    isReadOnly: readOnly ?? false,
    isDisabled: disabled ?? false,
    ...(placeholder ? { placeholder } : {}),
    ...(startIcon ? { startIcon } : {}),
    ...(autoComplete ? { autoComplete } : {}),
  };
  return multiline ? (
    <TextArea {...common} rows={rows ?? minRows ?? 3} />
  ) : (
    <ResettableTextField
      {...common}
      type={type}
      resettable={resettable ?? false}
      hasAutoFocus={autoFocus ?? false}
    />
  );
}
