import { Icon } from "@astryxdesign/core/Icon";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { findParentNode } from "@tiptap/core";
import { useEditorState, type Editor } from "@tiptap/react";
import { useTranslate } from "ra-core";
import { useEditorSelection } from "./useEditorSelection";
import { useTiptapEditor } from "./useTiptapEditor";
import { astryxSize, type RichTextButtonProps } from "./size";

export { ColorButtons, type ColorButtonsProps } from "./ColorButtons";
export { LevelSelect, type LevelSelectProps } from "./LevelSelect";

const icon = (name: string) => <Icon icon={`ra:${name}`} />;

const formatValues = ["bold", "italic", "underline", "strike", "code"] as const;
type Format = (typeof formatValues)[number];
const formatActions: Record<Format, (editor: Editor) => boolean> = {
  bold: (editor) => editor.chain().focus().toggleBold().run(),
  italic: (editor) => editor.chain().focus().toggleItalic().run(),
  underline: (editor) => editor.chain().focus().toggleUnderline().run(),
  strike: (editor) => editor.chain().focus().toggleStrike().run(),
  code: (editor) => editor.chain().focus().toggleCode().run(),
};
const formatLabels: Record<Format, [string, string]> = {
  bold: ["ra.tiptap.bold", "Bold"],
  italic: ["ra.tiptap.italic", "Italic"],
  underline: ["ra.tiptap.underline", "Underline"],
  strike: ["ra.tiptap.strike", "Strikethrough"],
  code: ["ra.tiptap.code", "Code"],
};

export type FormatButtonsProps = RichTextButtonProps;

export const FormatButtons = ({ size }: FormatButtonsProps) => {
  const editor = useTiptapEditor();
  const translate = useTranslate();
  const values = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor ? formatValues.filter((value) => editor.isActive(value)) : [],
  });

  // 바뀐 서식만 켜고 끈다(react-admin과 같다).
  const handleChange = (next: string | string[] | null) => {
    const selected = Array.isArray(next) ? next : [];
    for (const format of formatValues) {
      if (!editor) return;
      if (editor.isActive(format) !== selected.includes(format)) formatActions[format](editor);
    }
  };

  return (
    <ToggleButtonGroup
      type="multiple"
      label={translate("ra.tiptap.format", { _: "Format" })}
      size={astryxSize(size)}
      isDisabled={!editor?.isEditable}
      value={values ?? []}
      onChange={handleChange}
    >
      {formatValues.map((format) => {
        const [key, _] = formatLabels[format];
        return (
          <ToggleButton
            key={format}
            value={format}
            label={translate(key, { _ })}
            icon={icon(format)}
            isIconOnly
          />
        );
      })}
    </ToggleButtonGroup>
  );
};

const alignmentValues = ["left", "center", "right", "justify"] as const;
const alignmentLabels: Record<(typeof alignmentValues)[number], [string, string, string]> = {
  left: ["ra.tiptap.align_left", "Align left", "alignLeft"],
  center: ["ra.tiptap.align_center", "Center", "alignCenter"],
  right: ["ra.tiptap.align_right", "Align right", "alignRight"],
  justify: ["ra.tiptap.align_justify", "Justify", "alignJustify"],
};

export type AlignmentButtonsProps = RichTextButtonProps;

export const AlignmentButtons = ({ size }: AlignmentButtonsProps) => {
  const editor = useTiptapEditor();
  const translate = useTranslate();
  const value = useEditorState({
    editor,
    selector: ({ editor }) =>
      (editor && alignmentValues.find((v) => editor.isActive({ textAlign: v }))) ?? "left",
  });

  return (
    <ToggleButtonGroup
      label={translate("ra.tiptap.alignment", { _: "Alignment" })}
      size={astryxSize(size)}
      isDisabled={!editor?.isEditable}
      value={value ?? "left"}
      onChange={(next) => {
        // 켜진 정렬을 다시 누르면(null) 아무것도 하지 않는다(react-admin과 같다).
        if (editor && typeof next === "string") editor.chain().focus().setTextAlign(next).run();
      }}
    >
      {alignmentValues.map((align) => {
        const [key, _, name] = alignmentLabels[align];
        return (
          <ToggleButton
            key={align}
            value={align}
            label={translate(key, { _ })}
            icon={icon(name)}
            isIconOnly
          />
        );
      })}
    </ToggleButtonGroup>
  );
};

const listValues = ["bulletList", "orderedList"] as const;
type ListType = (typeof listValues)[number];
const listActions: Record<ListType, (editor: Editor) => boolean> = {
  bulletList: (editor) => editor.chain().focus().toggleBulletList().run(),
  orderedList: (editor) => editor.chain().focus().toggleOrderedList().run(),
};
const innermostListType = (editor: Editor) =>
  findParentNode((node) => (listValues as readonly string[]).includes(node.type.name))(
    editor.state.selection,
  )?.node.type.name as ListType | undefined;

export type ListButtonsProps = RichTextButtonProps;

export const ListButtons = ({ size }: ListButtonsProps) => {
  const editor = useTiptapEditor();
  const translate = useTranslate();
  const value = useEditorState({
    editor,
    selector: ({ editor }) => (editor ? (innermostListType(editor) ?? null) : null),
  });

  return (
    <ToggleButtonGroup
      label={translate("ra.tiptap.list", { _: "List" })}
      size={astryxSize(size)}
      isDisabled={!editor?.isEditable}
      value={value ?? null}
      onChange={(next) => {
        if (!editor) return;
        // 켜진 목록을 다시 누르면 가장 안쪽 목록을 끈다(react-admin과 같다).
        const type = typeof next === "string" ? (next as ListType) : innermostListType(editor);
        if (type) listActions[type](editor);
      }}
    >
      <ToggleButton
        value="bulletList"
        label={translate("ra.tiptap.list_bulleted", { _: "Bulleted list" })}
        icon={icon("bulletList")}
        isIconOnly
      />
      <ToggleButton
        value="orderedList"
        label={translate("ra.tiptap.list_numbered", { _: "Numbered list" })}
        icon={icon("orderedList")}
        isIconOnly
      />
    </ToggleButtonGroup>
  );
};

export type LinkButtonsProps = RichTextButtonProps;

export const LinkButtons = ({ size }: LinkButtonsProps) => {
  const editor = useTiptapEditor();
  const translate = useTranslate();
  const selection = useEditorSelection();
  const isActive = useEditorState({
    editor,
    selector: ({ editor }) => (editor ? editor.isActive("link") : false),
  });

  const handleClick = () => {
    if (!editor?.can().setLink({ href: "" })) return;
    const url = window.prompt("URL");
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      // 취소(null)도 react-admin과 같이 그대로 넘긴다. Tiptap은 href 없는 링크로 둔다.
      .setLink({ href: url as string })
      .run();
  };

  return (
    <ToggleButton
      label={translate("ra.tiptap.link", { _: "Add a link" })}
      size={astryxSize(size)}
      icon={icon("link")}
      isIconOnly
      isDisabled={!editor?.isEditable || !selection}
      isPressed={isActive ?? false}
      onPressedChange={handleClick}
    />
  );
};

export type QuoteButtonsProps = RichTextButtonProps;

export const QuoteButtons = ({ size }: QuoteButtonsProps) => {
  const editor = useTiptapEditor();
  const translate = useTranslate();
  const isActive = useEditorState({
    editor,
    selector: ({ editor }) => (editor ? editor.isActive("blockquote") : false),
  });

  return (
    <ToggleButton
      label={translate("ra.tiptap.blockquote", { _: "Blockquote" })}
      size={astryxSize(size)}
      icon={icon("quote")}
      isIconOnly
      isDisabled={!editor?.isEditable}
      isPressed={isActive ?? false}
      onPressedChange={() => editor?.chain().focus().toggleBlockquote().run()}
    />
  );
};

export type ClearButtonsProps = RichTextButtonProps;

export const ClearButtons = ({ size }: ClearButtonsProps) => {
  const editor = useTiptapEditor();
  const translate = useTranslate();

  return (
    <ToggleButton
      label={translate("ra.tiptap.clear_format", { _: "Clear format" })}
      size={astryxSize(size)}
      icon={icon("clearFormat")}
      isIconOnly
      isDisabled={!editor?.isEditable}
      isPressed={false}
      onPressedChange={() => editor?.chain().focus().unsetAllMarks().run()}
    />
  );
};

export type ImageButtonsProps = RichTextButtonProps;

export const ImageButtons = ({ size }: ImageButtonsProps) => {
  const editor = useTiptapEditor();
  const translate = useTranslate();

  const addImage = () => {
    const url = window.prompt(translate("ra.tiptap.image_dialog", { _: "Image URL" }));
    if (url) editor?.chain().focus().setImage({ src: url }).run();
  };

  return (
    <ToggleButton
      label={translate("ra.tiptap.image", { _: "Image" })}
      size={astryxSize(size)}
      icon={icon("image")}
      isIconOnly
      isDisabled={!editor?.isEditable}
      isPressed={false}
      onPressedChange={addImage}
    />
  );
};
