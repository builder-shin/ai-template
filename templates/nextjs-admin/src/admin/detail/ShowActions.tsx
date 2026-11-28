import { useResourceDefinition } from "ra-core";
import { EditButton } from "../button/EditButton";
import { TopToolbar } from "../layout/TopToolbar";

export interface ShowActionsProps {
  className?: string;
  hasCreate?: boolean;
  hasEdit?: boolean;
  hasList?: boolean;
  hasShow?: boolean;
  resource?: string;
}

/** ShowView의 기본 actions. 편집 화면이 있으면 EditButton. 권한은 버튼이 본다. */
export function ShowActions({ className, ...props }: ShowActionsProps) {
  const { hasEdit } = useResourceDefinition(props);
  return <TopToolbar className={className}>{hasEdit && <EditButton />}</TopToolbar>;
}
