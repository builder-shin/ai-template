import { MultiSelector, type MultiSelectorProps } from "@astryxdesign/core/MultiSelector";
import { useInput } from "ra-core";
import { Labeled } from "../detail/Labeled";
import { LinearProgress } from "../layout/LinearProgress";
import type { CommonInputProps } from "./TextInput";
import { useChoiceInput, type ChoiceInputProps } from "./useChoiceInput";
import { inputClassName, toOriginalValues, useInputParts } from "./useInputParts";

export type SelectArrayInputProps = Omit<CommonInputProps, "source"> &
  ChoiceInputProps & {
    /** Astryx MultiSelector에 그대로 넘긴다(MUI SelectProps 자리). */
    options?: Partial<MultiSelectorProps>;
    placeholder?: string;
  };

export function SelectArrayInput(props: SelectArrayInputProps) {
  const { className, label, options, placeholder } = props;
  const choice = useChoiceInput(props);
  const { source, resource } = choice;
  const res = resource ? { resource } : {};
  const input = useInput({ ...props, source, ...res });
  const { field } = input;
  const parts = useInputParts({ ...props, source }, input);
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
  return (
    <MultiSelector
      {...parts}
      {...(status ? { status } : {})}
      triggerDisplay="badges"
      options={choice.options.map((option) => ({
        ...option,
        label: typeof option.label === "string" ? option.label : option.value,
      }))}
      value={current.map(String)}
      // Astryx는 문자열만 다루므로 원래 선택지 값(숫자 id 등)으로 되돌린다.
      onChange={(values) =>
        field.onChange(toOriginalValues(values, [...choice.values, ...current]))
      }
      onOpenChange={(isOpen) => isOpen || field.onBlur()}
      htmlName={field.name}
      isDisabled={props.disabled ?? false}
      isReadOnly={props.readOnly ?? false}
      {...(placeholder ? { placeholder } : {})}
      {...options}
    />
  );
}
