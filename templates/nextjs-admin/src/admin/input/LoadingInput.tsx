import { FieldLabel } from "@astryxdesign/core/Field";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VStack } from "@astryxdesign/core/Stack";
import { useTimeout } from "ra-core";
import { useId, type ReactNode } from "react";
import { InputHelperText } from "./InputHelperText";

export interface LoadingInputProps {
  className?: string;
  helperText?: ReactNode;
  label?: ReactNode;
  timeout?: number;
}

/** 선택지를 불러오는 동안 입력 자리를 지킨다. timeout(기본 1000ms)이 지나면 입력 칸 높이의 Skeleton을 보인다. */
export function LoadingInput({ className, helperText, label, timeout = 1000 }: LoadingInputProps) {
  const id = useId();
  const oneSecondHasPassed = useTimeout(timeout);
  return (
    <VStack gap={0.5} className={className ?? ""}>
      {typeof label === "string" ? <FieldLabel label={label} inputID={id} isGroupLabel /> : label}
      {oneSecondHasPassed ? <Skeleton height="var(--size-element-md)" /> : null}
      <InputHelperText helperText={helperText} />
    </VStack>
  );
}
