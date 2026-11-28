import { CreateBase, type CreateBaseProps, type Identifier, type RaRecord } from "ra-core";
import { Loading } from "../layout/Loading";
import { CreateView, type CreateViewProps } from "./CreateView";

export interface CreateProps<
  RecordType extends Omit<RaRecord, "id"> = RaRecord,
  MutationOptionsError = Error,
  ResultRecordType extends RaRecord = RecordType & { id: Identifier },
>
  extends
    Omit<
      CreateBaseProps<RecordType, ResultRecordType, MutationOptionsError>,
      "children" | "render"
    >,
    CreateViewProps {}

const defaultAuthLoading = <Loading />;

/** CreateBase(ra-core, 기본 redirect: 편집 화면이 있으면 "edit")가 저장하고 CreateView가 그린다. */
export function Create<
  RecordType extends Omit<RaRecord, "id"> = RaRecord,
  ResultRecordType extends RaRecord = RecordType & { id: Identifier },
>(props: CreateProps<RecordType, Error, ResultRecordType>) {
  // render·children은 View 몫이다. 나머지 View props는 Base가 무시한다.
  const { children, render, ...base } = props;
  if (!render && !children) {
    throw new Error("<Create> requires either a `render` prop or `children` prop");
  }
  return (
    <CreateBase<RecordType, ResultRecordType>
      {...base}
      authLoading={base.authLoading ?? base.loading ?? defaultAuthLoading}
    >
      <CreateView {...props} />
    </CreateBase>
  );
}
