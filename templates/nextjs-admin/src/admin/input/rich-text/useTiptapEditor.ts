import type { Editor } from "@tiptap/react";
import { useContext, useEffect, useState } from "react";
import { TiptapEditorContext } from "./TiptapEditorContext";

/** 만들어진 편집기를 돌려준다. 만들어지기 전이면 null이다(ra-input-rich-text와 같다). */
export const useTiptapEditor = () => {
  const editor = useContext(TiptapEditorContext);
  const [created, setCreated] = useState<Editor | null>(null);

  useEffect(() => {
    if (editor == null) return;
    const onReady = () => setCreated(editor);
    editor.on("create", onReady);
    return () => {
      editor.off("create", onReady);
    };
  }, [editor]);

  // react-admin은 effect에서 isEditable로 준비를 정한다(핫 리로드처럼 이미 만들어진 편집기). 같은 값을 렌더에서 읽는다.
  if (editor == null) return null;
  return created === editor || editor.isEditable ? editor : null;
};
