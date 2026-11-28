import { Switch, type SwitchProps } from "@astryxdesign/core/Switch";
import { useInput } from "ra-core";
import type { CommonInputProps } from "./TextInput";
import { useInputParts } from "./useInputParts";

export type BooleanInputProps = CommonInputProps & {
  /** Astryx Switch에 그대로 넘긴다(MUI SwitchProps 자리). */
  options?: Partial<SwitchProps>;
};

export function BooleanInput(props: BooleanInputProps) {
  const { defaultValue = false, disabled, readOnly, options } = props;
  const input = useInput({ ...props, defaultValue, type: "checkbox" });
  const { field } = input;
  const { containerClassName, ...parts } = useInputParts(props, input);
  return (
    <Switch
      {...parts}
      className={containerClassName}
      // Astryx는 이 컨트롤에 native required를 달아 브라우저 검증이 ra 검증 문구를 가로챈다. 필수 표시를 끈다.
      isRequired={false}
      value={Boolean(field.value)}
      onChange={(checked) => {
        field.onChange(checked);
        field.onBlur();
      }}
      htmlName={field.name}
      isDisabled={Boolean(disabled || readOnly)}
      {...options}
    />
  );
}
