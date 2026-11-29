import { AutocompleteInput, type AutocompleteInputProps } from "./AutocompleteInput";

export type AutocompleteArrayInputProps = Omit<
  AutocompleteInputProps,
  "defaultValue" | "multiple"
> & {
  defaultValue?: unknown[];
};

/** react-admin과 같이 multiple AutocompleteInput이다. 값은 id 배열이고 Astryx `Tokenizer`로 그린다. */
export function AutocompleteArrayInput({ defaultValue, ...props }: AutocompleteArrayInputProps) {
  const value = defaultValue ?? (props.disabled ? undefined : []);
  return (
    <AutocompleteInput
      {...props}
      multiple
      {...(value !== undefined ? { defaultValue: value } : {})}
    />
  );
}
