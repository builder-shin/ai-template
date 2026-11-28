import { VStack } from "@astryxdesign/core/Stack";
import {
  useFilterContext,
  useListContext,
  useResourceDefinition,
  type ListControllerResult,
  type RaRecord,
} from "ra-core";
import { cloneElement, type ReactElement, type ReactNode } from "react";
import { CreateButton } from "../button/CreateButton";
import { ExportButton } from "../button/ExportButton";
import { Title } from "../layout/Title";
import { TopToolbar } from "../layout/TopToolbar";
import { Empty } from "./Empty";
import { FilterButton } from "./filter/FilterButton";
import { ListToolbar } from "./ListToolbar";
import { Pagination } from "./Pagination";

interface ListActionsProps {
  className?: string;
  filters?: ReactElement;
}

/** 필터가 있으면 FilterButton, 생성 화면이 있으면 CreateButton, exporter가 false가 아니면 ExportButton */
function ListActions({ className, filters: filtersProp }: ListActionsProps) {
  const { displayedFilters, filterValues, exporter, showFilter, resource } = useListContext();
  const { hasCreate } = useResourceDefinition();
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
      {exporter !== false && <ExportButton resource={resource} />}
    </TopToolbar>
  );
}

export interface ListViewProps<RecordType extends RaRecord = RaRecord> {
  actions?: ReactElement | false;
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
  empty?: ReactNode;
  emptyWhileLoading?: boolean;
  filters?: ReactElement | ReactElement[];
  pagination?: ReactNode | false;
  render?: (props: ListControllerResult<RecordType, Error>) => ReactNode;
  title?: ReactNode;
}

const defaultActions = <ListActions />;
const defaultPagination = <Pagination />;
const defaultEmpty = <Empty />;

export function ListView<RecordType extends RaRecord = RaRecord>({
  actions = defaultActions,
  aside,
  children,
  className,
  empty = defaultEmpty,
  emptyWhileLoading,
  filters,
  pagination = defaultPagination,
  render,
  title,
}: ListViewProps<RecordType>) {
  const listContext = useListContext<RecordType>();
  const {
    defaultTitle,
    data,
    error,
    isPending,
    filterValues,
    total,
    hasNextPage,
    hasPreviousPage,
  } = listContext;
  if ((!children && !render) || (!data && isPending && emptyWhileLoading)) return null;

  const shouldRenderEmptyPage =
    !error &&
    !isPending &&
    (total === 0 ||
      (total == null &&
        hasPreviousPage === false &&
        hasNextPage === false &&
        (data as RecordType[] | undefined)?.length === 0)) &&
    !Object.keys(filterValues).length &&
    empty !== false;

  return (
    <VStack className={["list-page", className].filter(Boolean).join(" ")} gap={3}>
      {title !== false && <Title title={title} {...(defaultTitle ? { defaultTitle } : {})} />}
      {shouldRenderEmptyPage ? (
        empty
      ) : (
        <VStack gap={2}>
          {filters || actions ? <ListToolbar filters={filters} actions={actions} /> : null}
          {render ? render(listContext) : children}
          {pagination !== false ? pagination : null}
        </VStack>
      )}
      {aside}
    </VStack>
  );
}
