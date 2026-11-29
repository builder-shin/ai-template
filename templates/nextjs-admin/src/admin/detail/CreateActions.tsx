import { useResourceDefinition } from "ra-core";
import { ListButton } from "../button/ListButton";
import { TopToolbar } from "../layout/TopToolbar";

export interface CreateActionsProps {
  className?: string;
  hasCreate?: boolean;
  hasEdit?: boolean;
  hasList?: boolean;
  hasShow?: boolean;
  resource?: string;
}

/** 생성 화면 actions. 목록 화면이 있으면 ListButton. react-admin처럼 CreateView의 기본 actions는 없다. */
export function CreateActions({ className, ...props }: CreateActionsProps) {
  const { hasList } = useResourceDefinition(props);
  return <TopToolbar className={className}>{hasList && <ListButton />}</TopToolbar>;
}
