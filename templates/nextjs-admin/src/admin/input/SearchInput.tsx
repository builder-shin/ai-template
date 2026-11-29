import { useTranslate } from "ra-core";
import { TextInput, type TextInputProps } from "./TextInput";

export type SearchInputProps = Omit<TextInputProps, "source"> & { source?: string };

export function SearchInput({ label, source = "q", ...rest }: SearchInputProps) {
  const translate = useTranslate();
  if (label) {
    throw new Error(
      "<SearchInput> isn't designed to be used with a label prop. Use <TextInput> if you need a label.",
    );
  }
  return (
    <TextInput
      source={source}
      label=""
      type="search"
      startIcon="search"
      resettable
      placeholder={translate("ra.action.search")}
      {...rest}
    />
  );
}
