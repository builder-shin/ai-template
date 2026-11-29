import { Field } from "@astryxdesign/core/Field";
import { VStack } from "@astryxdesign/core/Stack";
import { Color } from "@tiptap/extension-color";
import { Highlight } from "@tiptap/extension-highlight";
import { Image } from "@tiptap/extension-image";
import { TextAlign } from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import { EditorContent, useEditor, type EditorOptions } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { useInput } from "ra-core";
import { useEffect, type ReactNode } from "react";
import type { CommonInputProps } from "../TextInput";
import { useInputParts } from "../useInputParts";
import { RichTextInputToolbar } from "./RichTextInputToolbar";
import { TiptapEditorProvider } from "./TiptapEditorProvider";

export type RichTextInputProps = CommonInputProps & {
  editorOptions?: Partial<EditorOptions>;
  toolbar?: ReactNode;
};

/** react-admin과 같은 확장이다. Underline·Link는 StarterKit 3에 들어 있다. */
export const DefaultEditorOptions: Partial<EditorOptions> = {
  extensions: [
    StarterKit,
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Image.configure({
      inline: true,
      resize: { enabled: true, alwaysPreserveAspectRatio: true },
    }),
    TextStyle, // Color가 쓴다
    Color,
    Highlight.configure({ multicolor: true }),
  ],
};

type Attributes = Record<string, string>;

/** Tiptap 편집기로 고치고 값을 HTML 문자열로 둔다(ra-input-rich-text 5.15.7). */
export const RichTextInput = (props: RichTextInputProps) => {
  const {
    defaultValue = "",
    disabled = false,
    editorOptions = DefaultEditorOptions,
    readOnly = false,
    source,
    toolbar,
  } = props;
  const input = useInput({ ...props, source, defaultValue });
  const { id, field } = input;
  const parts = useInputParts(props, input);
  const labelId = `${id}-label`;

  const editor = useEditor(
    {
      // 화면은 클라이언트에서만 그린다. Next.js를 알아챈 Tiptap이 dev에서 매번 내는 경고를 막는다.
      immediatelyRender: false,
      ...editorOptions,
      editable: !disabled && !readOnly,
      content: field.value,
      editorProps: {
        ...editorOptions?.editorProps,
        attributes: {
          ...(editorOptions?.editorProps?.attributes as Attributes | undefined),
          id,
          // contenteditable은 라벨을 받지 못해 textbox 역할과 라벨 연결을 단다.
          role: "textbox",
          "aria-multiline": "true",
          "aria-labelledby": labelId,
        },
      },
    },
    [disabled, editorOptions, readOnly, id],
  );

  useEffect(() => {
    // Tiptap 3의 destroy() 뒤에는 commands가 없다. 다시 만드는 동안의 편집기는 건너뛴다(react-admin과 같다).
    if (!editor || editor.isDestroyed) return;
    const { from, to } = editor.state.selection;
    editor.commands.setContent(field.value, {
      emitUpdate: false,
      parseOptions: { preserveWhitespace: true },
    });
    editor.commands.setTextSelection({ from, to });
  }, [editor, field.value]);

  useEffect(() => {
    if (!editor) return;
    const handleEditorUpdate = () => {
      field.onChange(editor.isEmpty ? "" : editor.getHTML());
      field.onBlur();
    };
    editor.on("update", handleEditorUpdate);
    editor.on("blur", field.onBlur);
    return () => {
      editor.off("update", handleEditorUpdate);
      editor.off("blur", field.onBlur);
    };
  }, [editor, field]);

  return (
    <Field
      label={parts.label}
      isLabelHidden={parts.isLabelHidden}
      labelID={labelId}
      inputID={id}
      isRequired={parts.isRequired}
      isDisabled={disabled}
      className={`${parts.containerClassName} RaRichTextInput-root`}
      width="100%"
      {...(parts.description ? { description: parts.description } : {})}
      {...(parts.status ? { status: parts.status, statusVariant: "detached" as const } : {})}
    >
      <VStack gap={1}>
        <TiptapEditorProvider value={editor}>
          {toolbar || <RichTextInputToolbar />}
          <EditorContent editor={editor} className="RaRichTextInput-editorContent" />
        </TiptapEditorProvider>
      </VStack>
    </Field>
  );
};
