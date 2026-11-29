import { Selector } from "@astryxdesign/core/Selector";
import {
  useChoices,
  useChoicesContext,
  useGetRecordRepresentation,
  useInput,
  useSupportCreateSuggestion,
  useTranslate,
  type ChoicesProps,
  type SupportCreateSuggestionOptions,
} from "ra-core";
import { useEffect } from "react";
import type { CommonInputProps } from "./TextInput";
import { useInputParts } from "./useInputParts";

export type SelectInputProps = Omit<CommonInputProps, "source"> &
  ChoicesProps &
  Omit<SupportCreateSuggestionOptions, "handleChange" | "optionText" | "filter"> & {
    source?: string;
    emptyText?: string;
    emptyValue?: unknown;
    placeholder?: string;
  };

export function SelectInput(props: SelectInputProps) {
  const {
    choices: choicesProp,
    create,
    createLabel,
    createValue,
    createHintValue,
    onCreate,
    disableValue = "disabled",
    emptyText = "",
    emptyValue = "",
    isFetching: isFetchingProp,
    isLoading: isLoadingProp,
    isPending: isPendingProp,
    optionText,
    optionValue,
    resource: resourceProp,
    source: sourceProp,
    translateChoice,
    ...rest
  } = props;
  const translate = useTranslate();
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
    ...(createValue ? { createValue } : {}),
    ...(createHintValue ? { createHintValue } : {}),
  });
  // 선택지 props도 함께 넘긴다. useInput은 모르는 값을 무시한다(react-admin과 같다).
  const input = useInput({ ...props, resource, source });
  const { field, isRequired } = input;
  const parts = useInputParts({ ...props, source }, input);

  const choices = fetchError ? [] : (allChoices ?? []);
  // 만든 레코드는 react-admin과 같이 그 값으로 고른다.
  const support = useSupportCreateSuggestion({
    handleChange: (choice: unknown) => field.onChange(getChoiceValue(choice)),
    ...(create ? { create } : {}),
    ...(createLabel !== undefined ? { createLabel } : {}),
    ...(createValue ? { createValue } : {}),
    ...(createHintValue ? { createHintValue } : {}),
    ...(onCreate ? { onCreate } : {}),
    ...(optionText ? { optionText } : {}),
  });
  const createItem = create || onCreate ? support.getCreateItem() : null;
  const createOption = createItem && {
    value: String(createItem.id),
    label: String(createItem[typeof optionText === "string" ? optionText : "name"] ?? ""),
    disabled: false,
  };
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
    if (createItem && value === createItem.id) return void support.handleChange(value);
    if (value == null) return field.onChange(emptyValue);
    const choice = choices.find((item) => String(getChoiceValue(item)) === value);
    field.onChange(choice ? getChoiceValue(choice) : value);
  };
  const errorStatus = fetchError
    ? { type: "error" as const, message: translate(fetchError.message, { _: fetchError.message }) }
    : parts.status;
  const common = {
    ...parts,
    options: createOption ? [...options, createOption] : options,
    onBlur: () => field.onBlur(),
    htmlName: field.name,
    isLoading: isPending,
    isReadOnly: rest.readOnly ?? false,
    isDisabled: rest.disabled ?? false,
    // 빈 placeholder면 값 없는 Selector의 너비가 0이 된다. 그때는 Astryx 기본 문구("선택…")를 쓴다.
    ...(emptyText ? { placeholder: translate(emptyText, { _: emptyText }) } : {}),
    ...(errorStatus ? { status: errorStatus } : {}),
  };
  return (
    <>
      {isRequired ? (
        <Selector
          {...common}
          {...(selected != null ? { value: selected } : {})}
          onChange={change}
        />
      ) : (
        <Selector {...common} hasClear value={selected} onChange={change} />
      )}
      {support.createElement}
    </>
  );
}
