import { Selector } from "@astryxdesign/core/Selector";
import { useEditorState } from "@tiptap/react";
import { useTranslate } from "ra-core";
import { useTiptapEditor } from "./useTiptapEditor";
import { astryxSize, type RichTextSize } from "./size";

type Level = 1 | 2 | 3 | 4 | 5 | 6;
type LevelOption = { value: string; label: string; defaultLabel: string; level?: Level };

// react-admin과 같은 순서·번역 키다. 값은 Selector가 문자열을 받아 키 이름으로 둔다.
const options: LevelOption[] = [
  { value: "paragraph", label: "ra.tiptap.paragraph", defaultLabel: "Normal" },
  ...([1, 2, 3, 4, 5, 6] as const).map((level) => ({
    value: `heading${level}`,
    label: `ra.tiptap.heading${level}`,
    defaultLabel: `Heading ${level}`,
    level,
  })),
];
const fallback = options[0] as LevelOption;

export type LevelSelectProps = { size?: RichTextSize };

export const LevelSelect = ({ size }: LevelSelectProps) => {
  const translate = useTranslate();
  const editor = useTiptapEditor();
  const selected = useEditorState({
    editor,
    selector: ({ editor }) =>
      (editor &&
        options.find(({ level }) =>
          level ? editor.isActive("heading", { level }) : editor.isActive("paragraph"),
        )) ??
      fallback,
  });

  const handleChange = (value: string | null) => {
    const option = options.find((item) => item.value === value);
    if (!editor || !option) return;
    if (option.level) editor.chain().focus().setHeading({ level: option.level }).run();
    else editor.chain().focus().setParagraph().run();
  };

  return (
    <Selector
      label={translate("ra.tiptap.select_level", { _: "Select the level" })}
      isLabelHidden
      size={astryxSize(size)}
      variant="secondary"
      isDisabled={!editor?.isEditable}
      options={options.map((option) => ({
        value: option.value,
        label: translate(option.label, { _: option.defaultLabel }),
      }))}
      value={(selected ?? fallback).value}
      onChange={handleChange}
    />
  );
};
