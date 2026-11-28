import { HStack } from "@astryxdesign/core/Stack";
import { Toolbar } from "@astryxdesign/core/Toolbar";
import { useTranslate } from "ra-core";
import type { ReactNode } from "react";
import {
  AlignmentButtons,
  ClearButtons,
  ColorButtons,
  FormatButtons,
  ImageButtons,
  LevelSelect,
  LinkButtons,
  ListButtons,
  QuoteButtons,
} from "./buttons";
import { astryxSize, type RichTextSize } from "./size";

export type RichTextInputToolbarProps = {
  children?: ReactNode;
  /** 기본 자식에만 넘기는 크기다(react-admin과 같다). */
  size?: RichTextSize;
  className?: string;
};

/** RichTextInput의 툴바. 자식을 주지 않으면 react-admin과 같은 버튼 9개를 둔다. */
export const RichTextInputToolbar = (props: RichTextInputToolbarProps) => {
  const translate = useTranslate();
  const {
    size = "medium",
    className,
    children = (
      <>
        <LevelSelect size={size} />
        <FormatButtons size={size} />
        <ColorButtons size={size} />
        <AlignmentButtons size={size} />
        <ListButtons size={size} />
        <LinkButtons size={size} />
        <ImageButtons size={size} />
        <QuoteButtons size={size} />
        <ClearButtons size={size} />
      </>
    ),
  } = props;

  return (
    <Toolbar
      label={translate("ra.tiptap.toolbar", { _: "Rich text toolbar" })}
      size={astryxSize(size)}
      className={["RaRichTextInputToolbar-root", className].filter(Boolean).join(" ")}
      startContent={
        // react-admin과 같이 좁으면 줄을 바꾼다.
        <HStack gap={1} wrap="wrap" vAlign="center">
          {children}
        </HStack>
      }
    />
  );
};
