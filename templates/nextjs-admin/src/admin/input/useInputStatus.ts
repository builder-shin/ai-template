import { useTranslate, type TranslateFunction, type ValidationErrorMessage } from "ra-core";
import type { FieldError } from "react-hook-form";

export type InputStatus = { type: "error"; message: string };

// ra-core 검증기는 오류를 "@@react-admin@@" 뒤의 JSON으로 싣는다(ValidationError와 같은 해석).
const prefix = "@@react-admin@@";

/** react-admin ValidationError와 같이 검증 오류를 번역한다. */
export function translateValidationError(
  translate: TranslateFunction,
  raw: ValidationErrorMessage,
) {
  const error: ValidationErrorMessage =
    typeof raw === "string" && raw.startsWith(prefix) ? JSON.parse(raw.slice(prefix.length)) : raw;
  return typeof error === "string"
    ? translate(error, { _: error })
    : translate(error.message, { _: error.message, ...error.args });
}

/** react-admin ValidationError와 같이 번역한 Astryx status. 건드렸거나 제출한 뒤에만 낸다. */
export function useInputStatus(fieldState: {
  error?: FieldError | undefined;
  isTouched?: boolean;
  isSubmitted?: boolean;
}): InputStatus | undefined {
  const translate = useTranslate();
  const raw = fieldState.error?.message;
  if (!raw || !(fieldState.isTouched || fieldState.isSubmitted)) return undefined;
  return { type: "error", message: translateValidationError(translate, raw) };
}
