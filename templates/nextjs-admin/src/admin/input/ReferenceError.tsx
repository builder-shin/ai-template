import { TextInput } from "@astryxdesign/core/TextInput";
import type { ReactNode } from "react";

export interface ReferenceErrorProps {
  label?: ReactNode;
  error: Error;
}

/** react-admin ReferenceError(deprecated): 입력 자리에 오류 상태의 꺼진 입력을 둔다. */
export function ReferenceError({ label, error }: ReferenceErrorProps) {
  const text = typeof label === "string" ? label : "";
  return (
    <TextInput
      label={text}
      isLabelHidden={!text}
      value=""
      isDisabled
      status={{ type: "error", ...(error?.message ? { message: error.message } : {}) }}
    />
  );
}
