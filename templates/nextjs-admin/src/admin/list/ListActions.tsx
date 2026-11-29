import {
  useFilterContext,
  useListContext,
  useResourceContext,
  useResourceDefinition,
  type Exporter,
} from "ra-core";
import { cloneElement, type ReactElement } from "react";
import { CreateButton } from "../button/CreateButton";
import { ExportButton } from "../button/ExportButton";
import { TopToolbar } from "../layout/TopToolbar";
import { FilterButton } from "./filter/FilterButton";

export interface ListActionsProps {
  className?: string;
  exporter?: Exporter | boolean;
  filters?: ReactElement;
  hasCreate?: boolean;
  resource?: string;
}

/** 필터가 있으면 FilterButton, 생성 화면이 있으면 CreateButton, exporter가 false가 아니면 ExportButton */
export function ListActions(props: ListActionsProps) {
  const { className, filters: filtersProp } = props;
  const { displayedFilters, filterValues, exporter, showFilter } = useListContext();
  const resource = useResourceContext(props);
  const { hasCreate } = useResourceDefinition(props);
  const filters = useFilterContext() || filtersProp;
  return (
    <TopToolbar className={className}>
      {filtersProp
        ? cloneElement(filtersProp as ReactElement<Record<string, unknown>>, {
            resource,
            showFilter,
            displayedFilters,
            filterValues,
            context: "button",
          })
        : filters && <FilterButton />}
      {hasCreate && <CreateButton />}
      {exporter !== false && <ExportButton {...(resource ? { resource } : {})} />}
    </TopToolbar>
  );
}
