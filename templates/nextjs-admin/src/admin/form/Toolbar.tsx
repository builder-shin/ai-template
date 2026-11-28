import { HStack } from "@astryxdesign/core/Stack";
import { Children, type ReactNode } from "react";
import { DeleteButton } from "../button/DeleteButton";
import { SaveButton } from "../button/SaveButton";

export interface ToolbarProps {
  children?: ReactNode;
  className?: string;
  resource?: string;
}

/**
 * 자식이 없으면 SaveButton과 DeleteButton을 양 끝에 둔다. DeleteButton은 레코드·삭제 권한이 없으면 그리지 않는다.
 * 사용자 자식은 react-admin처럼 시작 쪽에 붙인다.
 */
export function Toolbar({ children, className, resource }: ToolbarProps) {
  const isDefault = Children.count(children) === 0;
  return (
    <HStack
      className={className ?? ""}
      gap={2}
      hAlign={isDefault ? "between" : "start"}
      paddingBlockStart={3}
      role="toolbar"
      vAlign="center"
    >
      {isDefault ? (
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
