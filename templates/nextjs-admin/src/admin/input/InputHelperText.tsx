import { FieldStatus } from "@astryxdesign/core/FieldStatus";
import { Text } from "@astryxdesign/core/Text";
import { useTranslate, type ValidationErrorMessage } from "ra-core";
import { isValidElement, type ReactNode } from "react";
import { translateValidationError } from "./useInputStatus";

export interface InputHelperTextProps {
  helperText?: ReactNode;
  error?: ValidationErrorMessage;
}

/** Astryx description 자리의 helperText. 문자열만 번역해 보인다(요소는 Astryx가 받지 않는다). */
export function useHelperText(helperText: ReactNode) {
  const translate = useTranslate();
  return typeof helperText === "string" && helperText.length > 0
    ? translate(helperText, { _: helperText })
    : undefined;
}

/** react-admin InputHelperText: 오류가 있으면 오류를, 없으면 번역한 helperText를 보인다. */
export function InputHelperText({ helperText, error }: InputHelperTextProps) {
  const translate = useTranslate();
  const text = useHelperText(helperText);
  if (error)
    return <FieldStatus type="error" message={translateValidationError(translate, error)} />;
  if (isValidElement(helperText)) return helperText;
  return text ? <Text type="supporting">{text}</Text> : null;
}
