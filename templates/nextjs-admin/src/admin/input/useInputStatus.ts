import { useTranslate, type ValidationErrorMessage } from "ra-core";
import type { FieldError } from "react-hook-form";

export type InputStatus = { type: "error"; message: string };

// ra-core 검증기는 오류를 "@@react-admin@@" 뒤의 JSON으로 싣는다(ValidationError와 같은 해석).
const prefix = "@@react-admin@@";

/** react-admin ValidationError와 같이 번역한 Astryx status. 건드렸거나 제출한 뒤에만 낸다. */
export function useInputStatus(fieldState: {
  error?: FieldError | undefined;
  isTouched?: boolean;
  isSubmitted?: boolean;
}): InputStatus | undefined {
  const translate = useTranslate();
  const raw = fieldState.error?.message;
  if (!raw || !(fieldState.isTouched || fieldState.isSubmitted)) return undefined;
  const error: ValidationErrorMessage = raw.startsWith(prefix)
    ? JSON.parse(raw.slice(prefix.length))
    : raw;
  const message =
    typeof error === "string"
      ? translate(error, { _: error })
      : translate(error.message, { _: error.message, ...error.args });
  return { type: "error", message };
}
