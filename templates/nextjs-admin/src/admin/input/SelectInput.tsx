import { Selector } from "@astryxdesign/core/Selector";
import {
  useChoices,
  useChoicesContext,
  useGetRecordRepresentation,
  useInput,
  useTranslate,
  useTranslateLabel,
  type ChoicesProps,
} from "ra-core";
import { useEffect } from "react";
import type { CommonInputProps } from "./TextInput";
import { useInputStatus } from "./useInputStatus";

export type SelectInputProps = Omit<CommonInputProps, "source"> &
  ChoicesProps & {
    source?: string;
    emptyText?: string;
    emptyValue?: unknown;
    placeholder?: string;
  };

export function SelectInput(props: SelectInputProps) {
  const {
    choices: choicesProp,
    className,
    disableValue = "disabled",
    emptyText = "",
    emptyValue = "",
    helperText,
    isFetching: isFetchingProp,
    isLoading: isLoadingProp,
    isPending: isPendingProp,
    label,
    optionText,
    optionValue,
    resource: resourceProp,
    source: sourceProp,
    translateChoice,
    ...rest
  } = props;
  const translate = useTranslate();
  const translateLabel = useTranslateLabel();
  useEffect(() => {
    if (emptyValue == null)
      throw new Error(
        "emptyValue being set to null or undefined is not supported. Use parse to turn the empty string into null.",
      );
  }, [emptyValue]);

  const {
    allChoices,
    isPending,
    error: fetchError,
    source,
    resource,
    isFromReference,
  } = useChoicesContext({
    ...(choicesProp ? { choices: choicesProp } : {}),
    ...(isLoadingProp !== undefined ? { isLoading: isLoadingProp } : {}),
    ...(isFetchingProp !== undefined ? { isFetching: isFetchingProp } : {}),
    ...(isPendingProp !== undefined ? { isPending: isPendingProp } : {}),
    ...(resourceProp ? { resource: resourceProp } : {}),
    ...(sourceProp ? { source: sourceProp } : {}),
  });
  if (source === undefined)
    throw new Error(
      "If you're not wrapping the SelectInput inside a ReferenceInput, you must provide the source prop",
    );
  if (!isPending && !fetchError && allChoices === undefined)
    throw new Error(
      "If you're not wrapping the SelectInput inside a ReferenceInput, you must provide the choices prop",
    );
  const getRecordRepresentation = useGetRecordRepresentation(resource);
  const { getChoiceText, getChoiceValue, getDisableValue } = useChoices({
    ...(optionText || isFromReference ? { optionText: optionText ?? getRecordRepresentation } : {}),
    ...(optionValue ? { optionValue } : {}),
    disableValue,
    translateChoice: translateChoice ?? !isFromReference,
  });
  // 선택지 props도 함께 넘긴다. useInput은 모르는 값을 무시한다(react-admin과 같다).
  const { field, fieldState, formState, isRequired } = useInput({ ...props, resource, source });
  const status = useInputStatus({ ...fieldState, isSubmitted: formState.isSubmitted });

  const choices = fetchError ? [] : (allChoices ?? []);
  const options = choices.map((choice) => {
    const text = getChoiceText(choice);
    const value = String(getChoiceValue(choice));
    return {
      value,
      label: typeof text === "string" ? text : value,
      disabled: Boolean(getDisableValue(choice)),
    };
  });
  const selected = field.value == null || field.value === emptyValue ? null : String(field.value);
  // Astryx는 문자열 값만 다루므로 원래 선택지 값(숫자 id 등)으로 되돌린다.
  const change = (value: string | null) => {
    if (value == null) return field.onChange(emptyValue);
    const choice = choices.find((item) => String(getChoiceValue(item)) === value);
    field.onChange(choice ? getChoiceValue(choice) : value);
  };
  const text = translateLabel({
    label,
    source,
    ...(resourceProp ? { resource: resourceProp } : {}),
  });
  const description =
    typeof helperText === "string" && helperText.length > 0
      ? translate(helperText, { _: helperText })
      : undefined;
  const errorStatus = fetchError
    ? { type: "error" as const, message: translate(fetchError.message, { _: fetchError.message }) }
    : status;
  const common = {
    label: typeof text === "string" ? text : source,
    isLabelHidden: typeof text !== "string",
    options,
    onBlur: () => field.onBlur(),
    htmlName: field.name,
    isRequired,
    isLoading: isPending,
    isReadOnly: rest.readOnly ?? false,
    isDisabled: rest.disabled ?? false,
    containerClassName: ["ra-input", `ra-input-${source}`, className].filter(Boolean).join(" "),
    // 빈 placeholder면 값 없는 Selector의 너비가 0이 된다. 그때는 Astryx 기본 문구("선택…")를 쓴다.
    ...(emptyText ? { placeholder: translate(emptyText, { _: emptyText }) } : {}),
    ...(description ? { description } : {}),
    ...(errorStatus ? { status: errorStatus } : {}),
  };
  return isRequired ? (
    <Selector {...common} {...(selected != null ? { value: selected } : {})} onChange={change} />
  ) : (
    <Selector {...common} hasClear value={selected} onChange={change} />
  );
}
