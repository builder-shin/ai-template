import type { Editor } from "@tiptap/react";
import type { ReactNode } from "react";
import { TiptapEditorContext } from "./TiptapEditorContext";

export type TiptapEditorProviderProps = {
  children: ReactNode;
  value: Editor | null;
};

export const TiptapEditorProvider = ({ children, value }: TiptapEditorProviderProps) => (
  <TiptapEditorContext.Provider value={value}>{children}</TiptapEditorContext.Provider>
);
