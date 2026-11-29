import { InfiniteListBase, type InfiniteListBaseProps, type RaRecord } from "ra-core";
import { Loading } from "../layout/Loading";
import { InfinitePagination } from "./InfinitePagination";
import { ListView, type ListViewProps } from "./ListView";

export interface InfiniteListProps<RecordType extends RaRecord = RaRecord>
  extends
    Omit<InfiniteListBaseProps<RecordType>, "children" | "render" | "empty">,
    ListViewProps<RecordType> {}

const defaultPagination = <InfinitePagination />;
const defaultFilter = {};
const defaultAuthLoading = <Loading />;

/** InfiniteListBase(ra-core)가 읽고 ListView가 그린다. 쪽 버튼 대신 InfinitePagination이다. */
export function InfiniteList<RecordType extends RaRecord = RaRecord>(
  props: InfiniteListProps<RecordType>,
) {
  const {
    debounce,
    disableAuthentication,
    disableSyncWithLocation,
    exporter,
    filter = defaultFilter,
    filterDefaultValues,
    authLoading = defaultAuthLoading,
    loading,
    pagination = defaultPagination,
    perPage = 10,
    queryOptions,
    resource,
    sort,
    storeKey,
    ...rest
  } = props;
  if (!props.render && !props.children) {
    throw new Error("<InfiniteList> requires either a `render` prop or `children` prop");
  }
  const optional = {
    debounce,
    disableAuthentication,
    disableSyncWithLocation,
    exporter,
    filterDefaultValues,
    loading,
    queryOptions,
    resource,
    sort,
    storeKey,
  };
  return (
    <InfiniteListBase<RecordType>
      {...(Object.fromEntries(
        Object.entries(optional).filter(([, value]) => value !== undefined),
      ) as Partial<InfiniteListBaseProps<RecordType>>)}
      filter={filter}
      authLoading={authLoading}
      perPage={perPage}
      // 오프라인 표시는 ListView 몫이라 끈다(react-admin과 같다).
      offline={false}
    >
      <ListView<RecordType> {...rest} pagination={pagination} />
    </InfiniteListBase>
  );
}
