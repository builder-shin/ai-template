import { EditBase, type EditBaseProps, type RaRecord } from "ra-core";
import { Loading } from "../layout/Loading";
import { EditView, type EditViewProps } from "./EditView";

export interface EditProps<RecordType extends RaRecord = RaRecord, ErrorType = Error>
  extends
    Omit<EditBaseProps<RecordType, ErrorType>, "children" | "render" | "error">,
    EditViewProps<RecordType> {}

const defaultAuthLoading = <Loading />;

/** EditBase(ra-core, 기본 mutationMode="undoable"·redirect="list")가 읽고 EditView가 그린다. */
export function Edit<RecordType extends RaRecord = RaRecord>(props: EditProps<RecordType>) {
  // render·children·error는 View 몫이다. 나머지 View props는 Base가 무시한다.
  const { children, error, render, ...base } = props;
  if (!render && !children) {
    throw new Error("<Edit> requires either a `render` prop or `children` prop");
  }
  return (
    <EditBase<RecordType>
      {...base}
      authLoading={base.authLoading ?? defaultAuthLoading}
      {...(base.redirectOnError === undefined && error ? { redirectOnError: false } : {})}
      // 오프라인 표시는 View 몫이라 Base에서 끈다(react-admin과 같다).
      offline={false}
    >
      <EditView<RecordType> {...props} />
    </EditBase>
  );
}
