import { FieldLabel } from "@astryxdesign/core/Field";
import { isValidElement, useId, type ReactNode } from "react";

/**
 * Radio·Checkbox 그룹의 보이는 라벨(react-admin의 legend+FieldTitle 자리)과 컨트롤에 줄 라벨 props.
 * Astryx 컨트롤은 isRequired면 native required를 달아서 보이는 필수 표시는 따로 그리고,
 * 컨트롤의 숨은 라벨은 비워 보이는 라벨을 aria-labelledby로 그룹 이름에 잇는다(한 번만 읽힌다).
 * 요소 라벨은 react-admin FieldTitle처럼 필수 표시 없이 그대로 보인다.
 */
export function useGroupLabel(
  label: ReactNode,
  parts: { label: string; isLabelHidden: boolean },
  isRequired: boolean,
) {
  const inputID = useId();
  const labelID = useId();
  if (parts.isLabelHidden)
    return { visible: isValidElement(label) ? label : null, control: { label: parts.label } };
  return {
    visible: (
      <FieldLabel
        label={parts.label}
        inputID={inputID}
        labelID={labelID}
        isGroupLabel
        isRequired={isRequired}
      />
    ),
    control: { label: "", "aria-labelledby": labelID },
  };
}
