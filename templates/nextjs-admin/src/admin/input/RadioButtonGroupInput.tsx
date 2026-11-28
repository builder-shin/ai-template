import { RadioList, RadioListItem, type RadioListProps } from "@astryxdesign/core/RadioList";
import { VStack } from "@astryxdesign/core/Stack";
import { useInput } from "ra-core";
import { Labeled } from "../detail/Labeled";
import { LinearProgress } from "../layout/LinearProgress";
import type { CommonInputProps } from "./TextInput";
import { useChoiceInput, type ChoiceInputProps } from "./useChoiceInput";
import { useGroupLabel } from "./useGroupLabel";
import { inputClassName, useInputParts } from "./useInputParts";

export type RadioButtonGroupInputProps = Omit<CommonInputProps, "source"> &
  ChoiceInputProps & {
    /** Astryx RadioList에 그대로 넘긴다(MUI RadioGroupProps 자리). */
    options?: Partial<RadioListProps>;
    row?: boolean;
  };

export function RadioButtonGroupInput(props: RadioButtonGroupInputProps) {
  const { className, label, options, row = true } = props;
  const choice = useChoiceInput(props, "RadioButtonGroupInput");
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
  const { containerClassName, ...control } = parts;
  const status = choice.fetchStatus ?? parts.status;
  // 필수 표시는 보이는 라벨(useGroupLabel)이 맡는다. Astryx는 isRequired면 native required를 단다.
  return (
    <VStack gap={0.5} hAlign="start" className={containerClassName}>
      {group.visible}
      <RadioList
        {...control}
        {...group.control}
        {...(status ? { status } : {})}
        isLabelHidden
        isRequired={false}
        value={field.value == null ? "" : String(field.value)}
        // react-admin(MUI RadioGroup {...field})과 같이 고른 값을 문자열로 내고 blur에서 touched가 된다.
        onChange={field.onChange}
        onBlur={field.onBlur}
        orientation={row ? "horizontal" : "vertical"}
        htmlName={field.name}
        isDisabled={Boolean(props.disabled || props.readOnly)}
        {...options}
      >
        {choice.options.map((option) => (
          <RadioListItem
            key={option.value}
            value={option.value}
            label={option.label}
            isDisabled={option.disabled}
          />
        ))}
      </RadioList>
    </VStack>
  );
}
