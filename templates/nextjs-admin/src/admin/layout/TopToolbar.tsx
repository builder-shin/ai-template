import { HStack } from "@astryxdesign/core/Stack";
import type { ReactNode } from "react";

export interface TopToolbarProps {
  children?: ReactNode;
  className?: string | undefined;
}

/** 목록·상세 위의 동작 버튼 줄. 끝에 붙여 놓는다. */
export function TopToolbar({ children, className }: TopToolbarProps) {
  return (
    <HStack className={className} gap={2} hAlign="end" vAlign="center" wrap="wrap">
      {children}
    </HStack>
  );
}
