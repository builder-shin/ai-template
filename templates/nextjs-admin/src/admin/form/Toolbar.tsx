import { HStack } from "@astryxdesign/core/Stack";
import { Children, type ReactNode } from "react";
import { DeleteButton } from "../button/DeleteButton";
import { SaveButton } from "../button/SaveButton";

export interface ToolbarProps {
  children?: ReactNode;
  className?: string;
  resource?: string;
}

/** 자식이 없으면 SaveButton과 DeleteButton을 양 끝에 둔다. DeleteButton은 레코드·삭제 권한이 없으면 그리지 않는다. */
export function Toolbar({ children, className, resource }: ToolbarProps) {
  return (
    <HStack
      className={className ?? ""}
      gap={2}
      hAlign="between"
      paddingBlockStart={3}
      role="toolbar"
      vAlign="center"
    >
      {Children.count(children) === 0 ? (
        <>
          <SaveButton />
          <DeleteButton {...(resource ? { resource } : {})} />
        </>
      ) : (
        children
      )}
    </HStack>
  );
}
