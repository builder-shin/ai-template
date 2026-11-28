import { Tokenizer } from "@astryxdesign/core/Tokenizer";
import { useInput } from "ra-core";
import type { CommonInputProps } from "./TextInput";
import { useInputParts } from "./useInputParts";

export type TextArrayInputProps = CommonInputProps & { placeholder?: string };

const toItem = (text: string) => ({ id: text, label: text });

// react-admin(freeSolo Autocomplete)과 같이 선택지 없이 입력한 글자를 그대로 하나 제안한다.
const typedText = {
  search: (query: string) => (query.trim() ? [toItem(query.trim())] : []),
  bootstrap: () => [],
};

export function TextArrayInput(props: TextArrayInputProps) {
  const { placeholder } = props;
  const input = useInput(props);
  const { field } = input;
  const values: string[] = Array.isArray(field.value) ? field.value : [];
  return (
    <Tokenizer
      {...useInputParts(props, input)}
      searchSource={typedText}
      debounceMs={0}
      value={values.map(toItem)}
      onChange={(items) => field.onChange(items.map((item) => item.label))}
      onBlur={() => field.onBlur()}
      htmlName={field.name}
      isDisabled={Boolean(props.disabled || props.readOnly)}
      {...(placeholder ? { placeholder } : {})}
    />
  );
}
