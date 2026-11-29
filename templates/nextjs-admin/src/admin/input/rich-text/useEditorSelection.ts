import { useEditorState } from "@tiptap/react";
import { useTiptapEditor } from "./useTiptapEditor";

/** 편집기에서 고른 글자다. 편집기가 없으면 null이다. */
export const useEditorSelection = () => {
  const editor = useTiptapEditor();
  return useEditorState({
    editor,
    selector: ({ editor }) =>
      editor
        ? editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to)
        : null,
  });
};
