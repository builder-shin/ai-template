import { TextInput } from "@astryxdesign/core/TextInput";
import { usePreferenceInput } from "ra-core";

export type PageTitleEditorProps = Record<string, never>;

/** 제목 preference를 바꾸는 편집기. 흐림이나 Enter에 저장한다. */
export function PageTitleEditor() {
  const field = usePreferenceInput("", "");
  return (
    <TextInput
      label="title"
      size="sm"
      width="100%"
      value={field.value ?? ""}
      onChange={(_, event) => field.onChange(event)}
      onBlur={field.onBlur}
      onKeyDown={field.onKeyDown}
    />
  );
}
