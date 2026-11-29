import { ShowBase, type RaRecord, type ShowBaseProps } from "ra-core";
import { Loading } from "../layout/Loading";
import { ShowView, type ShowViewProps } from "./ShowView";

export interface ShowProps<RecordType extends RaRecord = RaRecord>
  extends
    Omit<ShowBaseProps<RecordType>, "children" | "render" | "error">,
    ShowViewProps<RecordType> {}

const defaultAuthLoading = <Loading />;

/** ShowBase(ra-core)가 읽고 ShowView가 그린다. */
export function Show<RecordType extends RaRecord = RaRecord>(props: ShowProps<RecordType>) {
  // render·children·error는 View 몫이다. 나머지 View props는 Base가 무시한다.
  const { children, error, render, ...base } = props;
  if (!render && !children) {
    throw new Error("<Show> requires either a `render` prop or `children` prop");
  }
  return (
    <ShowBase<RecordType>
      {...base}
      authLoading={base.authLoading ?? defaultAuthLoading}
      // error 화면을 주면 기본으로 리디렉션하지 않고 ShowView 안에 보인다(react-admin과 같다).
      {...(base.redirectOnError === undefined && error ? { redirectOnError: false } : {})}
      // 오프라인 표시는 View 몫이라 Base에서 끈다(react-admin과 같다).
      offline={false}
    >
      <ShowView<RecordType> {...props} />
    </ShowBase>
  );
}
