import { List } from "@astryxdesign/core/List";
import type { ReactNode } from "react";
import { FilterListSection } from "./FilterListSection";

export interface FilterListProps {
  children?: ReactNode;
  className?: string;
  icon: ReactNode;
  label: string;
}

/** FilterListItem 묶음. 사이드바(List aside)에 둔다. */
export function FilterList({ children, ...rest }: FilterListProps) {
  return (
    <FilterListSection {...rest}>
      <List density="compact">{children}</List>
    </FilterListSection>
  );
}
