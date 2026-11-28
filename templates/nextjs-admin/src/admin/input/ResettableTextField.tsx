import {
  TextInput as AstryxTextInput,
  type TextInputProps as AstryxTextInputProps,
} from "@astryxdesign/core/TextInput";

export type ResettableTextFieldProps = Omit<AstryxTextInputProps, "hasClear"> & {
  className?: string;
  /** 값이 있으면 지우기 버튼(Astryx `hasClear`)을 보인다. */
  resettable?: boolean;
};

/** react-admin ResettableTextField. 지우기 버튼은 Astryx TextInput `hasClear`다. */
export function ResettableTextField({
  className,
  containerClassName,
  resettable = false,
  ...rest
}: ResettableTextFieldProps) {
  const container = [containerClassName, className].filter(Boolean).join(" ");
  return (
    <AstryxTextInput
      {...rest}
      {...(container ? { containerClassName: container } : {})}
      hasClear={resettable}
    />
  );
}
