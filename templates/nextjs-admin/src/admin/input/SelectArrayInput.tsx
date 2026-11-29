import { MultiSelector, type MultiSelectorProps } from "@astryxdesign/core/MultiSelector";
import {
  useChoices,
  useInput,
  useSupportCreateSuggestion,
  type SupportCreateSuggestionOptions,
} from "ra-core";
import { Labeled } from "../detail/Labeled";
import { LinearProgress } from "../layout/LinearProgress";
import type { CommonInputProps } from "./TextInput";
import { useChoiceInput, type ChoiceInputProps } from "./useChoiceInput";
import { inputClassName, toOriginalValues, useInputParts } from "./useInputParts";

export type SelectArrayInputProps = Omit<CommonInputProps, "source"> &
  ChoiceInputProps &
  Omit<SupportCreateSuggestionOptions, "handleChange" | "optionText" | "filter"> & {
    /** Astryx MultiSelector에 그대로 넘긴다(MUI SelectProps 자리). */
    options?: Partial<MultiSelectorProps>;
    placeholder?: string;
  };

export function SelectArrayInput(props: SelectArrayInputProps) {
  const { className, label, options, placeholder } = props;
  const { create, createLabel, createValue, onCreate, optionText, optionValue = "id" } = props;
  const choice = useChoiceInput(props);
  const { source, resource } = choice;
  const res = resource ? { resource } : {};
  const input = useInput({ ...props, source, ...res });
  const { field } = input;
  const parts = useInputParts({ ...props, source }, input);
  const { getChoiceValue } = useChoices({ optionValue });
  const support = useSupportCreateSuggestion({
    // 만든 레코드는 react-admin과 같이 값 끝에 더한다.
    handleChange: (choice: unknown) =>
      field.onChange([...((field.value as unknown[] | undefined) ?? []), getChoiceValue(choice)]),
    ...(create ? { create } : {}),
    ...(createLabel !== undefined ? { createLabel } : {}),
    ...(createValue ? { createValue } : {}),
    ...(onCreate ? { onCreate } : {}),
    ...(optionText ? { optionText } : {}),
  });
  const createItem = create || onCreate ? support.getCreateItem() : null;
  if (choice.isPending)
    return (
      <Labeled
        label={label}
        source={source}
        {...res}
        className={inputClassName(source, className)}
        isRequired={input.isRequired}
      >
        <LinearProgress />
      </Labeled>
    );
  // react-admin과 같이 배열이 아닌 값은 한 칸 배열로 본다.
  const current: unknown[] = Array.isArray(field.value)
    ? field.value
    : field.value
      ? [field.value]
      : [];
  const status = choice.fetchStatus ?? parts.status;
  const selectOptions: MultiSelectorProps["options"] = choice.options.map((option) => ({
    ...option,
    label: typeof option.label === "string" ? option.label : option.value,
  }));
  if (createItem)
    selectOptions.push({
      value: String(createItem.id),
      label: String(createItem[typeof optionText === "string" ? optionText : "name"] ?? ""),
      disabled: false,
    });
  return (
    <>
      <MultiSelector
        {...parts}
        {...(status ? { status } : {})}
        triggerDisplay="badges"
        options={selectOptions}
        value={current.map(String)}
        // Astryx는 문자열만 다루므로 원래 선택지 값(숫자 id 등)으로 되돌린다.
        onChange={(values) =>
          createItem && values.includes(String(createItem.id))
            ? void support.handleChange(createItem.id)
            : field.onChange(toOriginalValues(values, [...choice.values, ...current]))
        }
        onOpenChange={(isOpen) => isOpen || field.onBlur()}
        htmlName={field.name}
        isDisabled={props.disabled ?? false}
        isReadOnly={props.readOnly ?? false}
        {...(placeholder ? { placeholder } : {})}
        {...options}
      />
      {support.createElement}
    </>
  );
}
