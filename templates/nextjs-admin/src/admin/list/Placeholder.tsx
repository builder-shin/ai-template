import { Skeleton } from "@astryxdesign/core/Skeleton";

export interface PlaceholderProps {
  className?: string;
}

/** 글자 한 줄 높이의 자리. MUI 회색 span 대신 Astryx Skeleton이다. */
export function Placeholder({ className }: PlaceholderProps) {
  return <Skeleton {...(className ? { className } : {})} height="1em" />;
}
