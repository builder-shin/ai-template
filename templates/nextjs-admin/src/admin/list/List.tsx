import { ListBase, type ListBaseProps, type RaRecord } from "ra-core";
import { Loading } from "../layout/Loading";
import { ListView, type ListViewProps } from "./ListView";

export interface ListProps<RecordType extends RaRecord = RaRecord>
  extends
    Omit<ListBaseProps<RecordType>, "children" | "render" | "empty">,
    ListViewProps<RecordType> {}

const defaultFilter = {};
const defaultAuthLoading = <Loading />;

/** ListBase(ra-core)가 읽고 ListView가 그린다. */
export function List<RecordType extends RaRecord = RaRecord>(props: ListProps<RecordType>) {
  // render·empty·emptyWhileLoading은 ListView 몫이라 ListBase에 넘기지 않는다(react-admin과 같다).
  // ListBase에 emptyWhileLoading을 주면 offline={false}라 멈춘 요청도 빈 화면이 된다.
  const { render, empty: _empty, emptyWhileLoading: _emptyWhileLoading, children, ...rest } = props;
  if (!render && !children) {
    throw new Error("<List> requires either a `render` prop or `children` prop");
  }
  return (
    <ListBase<RecordType>
      {...rest}
      filter={rest.filter ?? defaultFilter}
      authLoading={rest.authLoading ?? defaultAuthLoading}
      perPage={rest.perPage ?? 10}
      // 오프라인 표시는 View 몫이라 Base에서 끈다(react-admin과 같다).
      offline={false}
    >
      <ListView<RecordType> {...props} />
    </ListBase>
  );
}
