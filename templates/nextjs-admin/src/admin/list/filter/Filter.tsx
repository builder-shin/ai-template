import { FilterContext } from "ra-core";
import { Children, type ReactNode } from "react";
import { FilterButton } from "./FilterButton";
import { FilterForm } from "./FilterForm";

export interface FilterProps {
  children: ReactNode;
  context?: "form" | "button";
  variant?: string;
}

/** 필터 버튼·폼 묶음. List filters에 주면 ListToolbar가 두 문맥으로 그린다. */
export function Filter({ children, context }: FilterProps) {
  return (
    <FilterContext.Provider value={Children.toArray(children)}>
      {context === "button" ? (
        <FilterButton className="RaFilter-button" />
      ) : (
        <FilterForm className="RaFilter-form" />
      )}
    </FilterContext.Provider>
  );
}
