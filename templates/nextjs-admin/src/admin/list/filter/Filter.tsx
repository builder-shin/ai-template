import { FilterContext } from "ra-core";
import { Children, type ReactNode } from "react";
import { FilterButton } from "./FilterButton";
import { FilterForm } from "./FilterForm";

export interface FilterProps {
  children: ReactNode;
  className?: string;
  context?: "form" | "button";
  resource?: string;
  /** react-admin처럼 받기만 한다. */
  variant?: string;
}

/** 필터 버튼·폼 묶음. List filters에 주면 ListToolbar가 두 문맥으로 그린다. */
export function Filter({ children, className, context, resource }: FilterProps) {
  // react-admin처럼 넘겨받은 props(className·resource)를 버튼·폼에 넘긴다.
  const rest = resource ? { resource } : {};
  const name = (base: string) => [base, className].filter(Boolean).join(" ");
  return (
    <FilterContext.Provider value={Children.toArray(children)}>
      {context === "button" ? (
        <FilterButton className={name("RaFilter-button")} {...rest} />
      ) : (
        <FilterForm className={name("RaFilter-form")} {...rest} />
      )}
    </FilterContext.Provider>
  );
}
