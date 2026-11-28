import { TextArea } from "@astryxdesign/core/TextArea";
import {
  TextInput as AstryxTextInput,
  type TextInputProps as AstryxTextInputProps,
} from "@astryxdesign/core/TextInput";
import { useInput, useTranslate, useTranslateLabel, type InputProps } from "ra-core";
import type { ReactNode } from "react";
import { useInputStatus } from "./useInputStatus";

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

/** helperText는 문자열만 Astryx description으로 보인다. */
function useDescription(helperText: ReactNode) {
  const translate = useTranslate();
  return typeof helperText === "string" && helperText.length > 0
    ? translate(helperText, { _: helperText })
    : undefined;
}

export function TextInput(props: TextInputProps) {
  const {
    className,
    label,
    helperText,
    resource,
    source,
    multiline = false,
    type = "text",
    resettable,
    minRows,
    rows,
    placeholder,
    startIcon,
    autoComplete,
    autoFocus,
    ...rest
  } = props;
  // 입력 전용 props도 함께 넘긴다. useInput은 모르는 값을 무시한다(react-admin과 같다).
  const { field, fieldState, formState, isRequired } = useInput({ ...props, type: "text" });
  const translateLabel = useTranslateLabel();
  const status = useInputStatus({ ...fieldState, isSubmitted: formState.isSubmitted });
  const description = useDescription(helperText);
  const text = translateLabel({ label, source, ...(resource ? { resource } : {}) });
  // 라벨을 끄면(label={false}·"") 보이지 않게 두고 자리표시자나 원본 이름으로 접근 이름을 준다.
  const hidden = typeof text !== "string";
  const accessibleLabel = hidden
    ? (placeholder ?? (translateLabel({ source, ...(resource ? { resource } : {}) }) as string))
    : text;
  const common = {
    label: accessibleLabel,
    isLabelHidden: hidden,
    value: field.value == null ? "" : String(field.value),
    onChange: (value: string) => field.onChange(value),
    onBlur: () => field.onBlur(),
    htmlName: field.name,
    isRequired,
    isReadOnly: rest.readOnly ?? false,
    isDisabled: rest.disabled ?? false,
    containerClassName: ["ra-input", `ra-input-${source}`, className].filter(Boolean).join(" "),
    ...(placeholder ? { placeholder } : {}),
    ...(description ? { description } : {}),
    ...(status ? { status } : {}),
    ...(startIcon ? { startIcon } : {}),
    ...(autoComplete ? { autoComplete } : {}),
  };
  return multiline ? (
    <TextArea {...common} rows={rows ?? minRows ?? 3} />
  ) : (
    <AstryxTextInput
      {...common}
      type={type}
      hasClear={resettable ?? false}
      hasAutoFocus={autoFocus ?? false}
    />
  );
}
