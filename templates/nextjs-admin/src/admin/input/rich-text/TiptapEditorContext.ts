import type { Editor } from "@tiptap/react";
import { createContext } from "react";

/** RichTextInput이 툴바 버튼에 Tiptap 편집기를 건넨다(ra-input-rich-text와 같다). */
export const TiptapEditorContext = createContext<Editor | null | undefined>(undefined);
