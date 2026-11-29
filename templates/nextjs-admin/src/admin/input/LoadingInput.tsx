import { VStack } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useTimeout } from "ra-core";
import { isValidElement, useId, type ReactNode } from "react";
import { useHelperText } from "./InputHelperText";

export interface LoadingInputProps {
  className?: string;
  helperText?: ReactNode;
  label?: ReactNode;
  timeout?: number;
}

/**
 * 선택지를 불러오는 동안 react-admin처럼 꺼진 입력 칸을 바로 그린다(화면이 튀지 않는다).
 * timeout(기본 1000ms)이 지나면 칸에 진행 표시(Astryx isLoading 스피너)만 더한다.
 * 요소 라벨은 react-admin처럼 칸 위에 보이고 aria-labelledby로 칸의 이름이 된다.
 */
export function LoadingInput({ className, helperText, label, timeout = 1000 }: LoadingInputProps) {
  const oneSecondHasPassed = useTimeout(timeout);
  const description = useHelperText(helperText);
  const labelID = useId();
  const element = isValidElement(label) ? label : null;
  const input = (
    <TextInput
      label={typeof label === "string" ? label : ""}
      isLabelHidden={typeof label !== "string"}
      value=""
      onChange={() => {}}
      isDisabled
      isLoading={oneSecondHasPassed}
      {...(element ? { "aria-labelledby": labelID } : {})}
      {...(description ? { description } : {})}
      {...(className && !element ? { containerClassName: className } : {})}
    />
  );
  if (!element) return input;
  return (
    <VStack gap={0.5} hAlign="start" className={className ?? ""}>
      <VStack id={labelID}>{element}</VStack>
      {input}
    </VStack>
  );
}
