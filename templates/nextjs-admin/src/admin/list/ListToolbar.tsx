import { HStack } from "@astryxdesign/core/Stack";
import { FilterContext } from "ra-core";
import { cloneElement, type ReactElement } from "react";
import { FilterForm } from "./filter/FilterForm";

export interface ListToolbarProps {
  actions?: ReactElement | false | undefined;
  className?: string | undefined;
  filters?: ReactElement | ReactElement[] | undefined;
}

/** 왼쪽은 검색 입력과 필터 칩, 오른쪽은 동작 버튼(끝이 열 보기) */
export function ListToolbar({ actions, className: classNameProp, filters }: ListToolbarProps) {
  const className = ["RaListToolbar", classNameProp].filter(Boolean).join(" ");
  if (Array.isArray(filters)) {
    return (
      <FilterContext.Provider value={filters}>
        <HStack className={className} gap={2} hAlign="between" vAlign="end" wrap="wrap">
          <FilterForm />
          {actions}
        </HStack>
      </FilterContext.Provider>
    );
  }
  return (
    <HStack className={className} gap={2} hAlign="between" vAlign="end" wrap="wrap">
      {filters && cloneElement(filters as ReactElement<{ context?: string }>, { context: "form" })}
      {actions &&
        cloneElement(actions as ReactElement<{ filters?: unknown }>, {
          filters,
          ...(actions.props as object),
        })}
    </HStack>
  );
}
