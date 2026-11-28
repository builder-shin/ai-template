import {
  CheckboxList,
  CheckboxListItem,
  type CheckboxListProps,
} from "@astryxdesign/core/CheckboxList";
import { VStack } from "@astryxdesign/core/Stack";
import { useInput } from "ra-core";
import { Labeled } from "../detail/Labeled";
import { LinearProgress } from "../layout/LinearProgress";
import type { CommonInputProps } from "./TextInput";
import { useChoiceInput, type ChoiceInputProps } from "./useChoiceInput";
import { useGroupLabel } from "./useGroupLabel";
import { inputClassName, toOriginalValues, useInputParts } from "./useInputParts";

export type CheckboxGroupInputProps = Omit<CommonInputProps, "source"> &
  ChoiceInputProps & {
    /** Astryx CheckboxList에 그대로 넘긴다(MUI CheckboxProps 자리). */
    options?: Partial<CheckboxListProps>;
  };

export function CheckboxGroupInput(props: CheckboxGroupInputProps) {
  const { className, label, options } = props;
  const choice = useChoiceInput(props, "CheckboxGroupInput");
  const { source, resource } = choice;
  const res = resource ? { resource } : {};
  const input = useInput({ ...props, source, ...res });
  const { field } = input;
  const parts = useInputParts({ ...props, source }, input);
  const group = useGroupLabel(label, parts, input.isRequired);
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
  const current: unknown[] = Array.isArray(field.value) ? field.value : [];
  const { containerClassName, ...control } = parts;
  const status = choice.fetchStatus ?? parts.status;
  // 필수 표시는 보이는 라벨(useGroupLabel)이 맡는다. Astryx는 isRequired면 native required를 단다.
  return (
    <VStack gap={0.5} hAlign="start" className={containerClassName}>
      {group.visible}
      <CheckboxList
        {...control}
        {...group.control}
        {...(status ? { status } : {})}
        isLabelHidden
        isRequired={false}
        value={current.map(String)}
        // Astryx는 문자열만 다루므로 원래 값(숫자 id 등)으로 되돌린다.
        onChange={(values) => {
          field.onChange(toOriginalValues(values, [...choice.values, ...current]));
          field.onBlur();
        }}
        isDisabled={props.disabled ?? false}
        isReadOnly={props.readOnly ?? false}
        {...options}
      >
        {choice.options.map((option) => (
          <CheckboxListItem
            key={option.value}
            value={option.value}
            label={option.label}
            isDisabled={option.disabled}
          />
        ))}
      </CheckboxList>
    </VStack>
  );
}
