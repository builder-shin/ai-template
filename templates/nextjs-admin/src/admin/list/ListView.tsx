import { HStack, VStack } from "@astryxdesign/core/Stack";
import { useListContext, type ListControllerResult, type RaRecord } from "ra-core";
import type { ReactElement, ReactNode } from "react";
import { Offline } from "../layout/Offline";
import { Title } from "../layout/Title";
import { Empty } from "./Empty";
import { ListActions } from "./ListActions";
import { ListToolbar } from "./ListToolbar";
import { Pagination } from "./Pagination";

export interface ListViewProps<RecordType extends RaRecord = RaRecord> {
  actions?: ReactElement | false;
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
  empty?: ReactNode;
  emptyWhileLoading?: boolean;
  filters?: ReactElement | ReactElement[];
  offline?: ReactNode | false;
  pagination?: ReactNode | false;
  render?: (props: ListControllerResult<RecordType, Error>) => ReactNode;
  title?: ReactNode;
}

const defaultActions = <ListActions />;
const defaultPagination = <Pagination />;
const defaultEmpty = <Empty />;
const defaultOffline = <Offline />;

export function ListView<RecordType extends RaRecord = RaRecord>({
  actions = defaultActions,
  aside,
  children,
  className,
  empty = defaultEmpty,
  emptyWhileLoading,
  filters,
  offline = defaultOffline,
  pagination = defaultPagination,
  render,
  title,
}: ListViewProps<RecordType>) {
  const listContext = useListContext<RecordType>();
  const {
    defaultTitle,
    data,
    error,
    isPaused,
    isPending,
    isPlaceholderData,
    filterValues,
    total,
    hasNextPage,
    hasPreviousPage,
  } = listContext;
  const showOffline =
    isPaused && (isPending || isPlaceholderData) && offline !== false && offline !== undefined;
  if ((!children && !render) || (!data && isPending && !isPaused && emptyWhileLoading)) return null;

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
      {title !== false && (
        <Title
          title={title}
          {...(defaultTitle ? { defaultTitle } : {})}
          preferenceKey={`${listContext.resource}.list.title`}
        />
      )}
      {/* react-admin처럼 aside는 목록 옆이다(Show·Edit View와 같은 HStack). */}
      <HStack gap={2} vAlign="start">
        <VStack className="RaList-main" gap={2} width="100%">
          {shouldRenderEmptyPage ? (
            empty
          ) : (
            <>
              {filters || actions ? <ListToolbar filters={filters} actions={actions} /> : null}
              {showOffline ? offline : render ? render(listContext) : children}
              {pagination !== false ? pagination : null}
            </>
          )}
        </VStack>
        {aside}
      </HStack>
    </VStack>
  );
}
