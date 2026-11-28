import { RadioList, RadioListItem, type RadioListProps } from "@astryxdesign/core/RadioList";
import { useInput } from "ra-core";
import { Labeled } from "../detail/Labeled";
import { LinearProgress } from "../layout/LinearProgress";
import type { CommonInputProps } from "./TextInput";
import { useChoiceInput, type ChoiceInputProps } from "./useChoiceInput";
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
  // Astryx는 이 컨트롤에 isRequired면 native required를 달아 브라우저 검증이 ra 검증 문구를 가로챈다.
  // 그래서 react-admin(FormLabel+FieldTitle)처럼 보이는 필수 표시만 Labeled의 FieldLabel이 맡는다.
  return (
    <Labeled
      label={label}
      source={source}
      {...res}
      className={containerClassName}
      isRequired={input.isRequired}
    >
      <RadioList
        {...control}
        {...(status ? { status } : {})}
        isLabelHidden
        isRequired={false}
        value={field.value == null ? "" : String(field.value)}
        // react-admin(MUI RadioGroup)과 같이 고른 값을 문자열로 낸다.
        onChange={(value) => {
          field.onChange(value);
          field.onBlur();
        }}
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
    </Labeled>
  );
}
