/** react-admin 툴바 크기(MUI)다. Astryx 크기로 바꿔 넘긴다. */
export type RichTextSize = "small" | "medium" | "large";

export const astryxSize = (size: RichTextSize | undefined) =>
  size === "small" ? "sm" : size === "large" ? "lg" : "md";

/** 툴바 버튼 9개가 함께 받는 props. MUI ToggleButton props 대신 크기만 받는다. */
export type RichTextButtonProps = { size?: RichTextSize };
