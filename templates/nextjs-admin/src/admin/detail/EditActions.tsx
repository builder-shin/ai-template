import { useResourceDefinition } from "ra-core";
import { ShowButton } from "../button/ShowButton";
import { TopToolbar } from "../layout/TopToolbar";

export interface EditActionsProps {
  className?: string;
  hasCreate?: boolean;
  hasEdit?: boolean;
  hasList?: boolean;
  hasShow?: boolean;
  resource?: string;
}

/** EditView의 기본 actions. 상세 화면이 있으면 ShowButton. 권한은 버튼이 본다. */
export function EditActions({ className, ...props }: EditActionsProps) {
  const { hasShow } = useResourceDefinition(props);
  return <TopToolbar className={className}>{hasShow && <ShowButton />}</TopToolbar>;
}
