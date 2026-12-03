import { useTranslateLabel, type useInput } from "ra-core";
import type { ReactNode } from "react";
import { useHelperText } from "./InputHelperText";
import { useInputStatus } from "./useInputStatus";

interface PartsProps {
  className?: string | undefined;
  helperText?: ReactNode;
  label?: ReactNode;
  placeholder?: string | undefined;
  resource?: string | undefined;
  source: string;
}

/** 입력 루트 class. react-admin과 같이 `ra-input ra-input-<source>`에 className을 더한다. */
export function inputClassName(source: string, className?: string) {
  return ["ra-input", `ra-input-${source}`, className].filter(Boolean).join(" ");
}

/**
 * Astryx 입력이 함께 받는 라벨·도움말·오류·필수·class props.
 * 라벨을 끄면(label={false}·"") 보이지 않게 두고 자리표시자나 source 라벨로 접근 이름을 준다.
 */
export function useInputParts(props: PartsProps, input: ReturnType<typeof useInput>) {
  const { className, helperText, label, placeholder, resource, source } = props;
  const translateLabel = useTranslateLabel();
  // fieldState를 펼치면 isValidating 게터까지 읽어 폼이 검증 중 상태를 구독한다. 그러면 나중에 붙은 입력(필터 칩)의
  // 등록이 렌더 중에 이 입력을 다시 그리게 해 "Cannot update a component while rendering" 경고가 난다.
  const { error, isTouched } = input.fieldState;
  const status = useInputStatus({ error, isTouched, isSubmitted: input.formState.isSubmitted });
  const description = useHelperText(helperText);
  const res = resource ? { resource } : {};
  const text = translateLabel({ label, source, ...res });
  const hidden = typeof text !== "string";
  return {
    label: hidden ? (placeholder ?? (translateLabel({ source, ...res }) as string)) : text,
    isLabelHidden: hidden,
    isRequired: input.isRequired,
    containerClassName: inputClassName(source, className),
    ...(description ? { description } : {}),
    ...(status ? { status } : {}),
  };
}

/** Astryx 문자열 값을 원래 값(숫자 id 등)으로 되돌린다. 모르는 값은 문자열 그대로다. */
export function toOriginalValues(values: string[], candidates: unknown[]) {
  return values.map((value) => candidates.find((item) => String(item) === value) ?? value);
}
