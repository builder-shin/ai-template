import { VStack } from "@astryxdesign/core/Stack";
import {
  ReferenceArrayFieldBase,
  genericMemo,
  useListContext,
  type RaRecord,
  type ReferenceArrayFieldBaseProps,
} from "ra-core";
import type { ReactNode } from "react";
import { LinearProgress } from "../layout/LinearProgress";
import { Offline } from "../layout/Offline";
import { SingleFieldList } from "./SingleFieldList";
import type { FieldProps } from "./TextField";

export interface ReferenceArrayFieldViewProps<
  RecordType extends RaRecord = RaRecord,
  ReferenceRecordType extends RaRecord = RaRecord,
> extends Omit<
  ReferenceArrayFieldBaseProps<RecordType, ReferenceRecordType>,
  "source" | "reference"
> {
  offline?: ReactNode;
  pagination?: ReactNode;
  className?: string;
}

export interface ReferenceArrayFieldProps<
  RecordType extends RaRecord = RaRecord,
  ReferenceRecordType extends RaRecord = RaRecord,
>
  extends
    ReferenceArrayFieldBaseProps<RecordType, ReferenceRecordType>,
    ReferenceArrayFieldViewProps<RecordType, ReferenceRecordType>,
    Omit<FieldProps<RecordType>, "source"> {}

const defaultOffline = <Offline variant="inline" />;

/** 레코드의 id 배열(source)로 reference 레코드를 getMany 한 번에 읽어 목록 문맥으로 준다. */
export function ReferenceArrayField<
  RecordType extends RaRecord = RaRecord,
  ReferenceRecordType extends RaRecord = RaRecord,
>(props: ReferenceArrayFieldProps<RecordType, ReferenceRecordType>) {
  const {
    pagination,
    children,
    className,
    render,
    offline = defaultOffline,
    ...controllerProps
  } = props;
  return (
    <ReferenceArrayFieldBase<RecordType, ReferenceRecordType> {...controllerProps}>
      <PureReferenceArrayFieldView<RecordType, ReferenceRecordType>
        {...(className ? { className } : {})}
        {...(render ? { render } : {})}
        offline={offline}
        pagination={pagination}
      >
        {children}
      </PureReferenceArrayFieldView>
    </ReferenceArrayFieldBase>
  );
}

export function ReferenceArrayFieldView<
  RecordType extends RaRecord = RaRecord,
  ReferenceRecordType extends RaRecord = RaRecord,
>(props: ReferenceArrayFieldViewProps<RecordType, ReferenceRecordType>) {
  const { children, render, offline, pagination, className } = props;
  const listContext = useListContext<ReferenceRecordType>();
  const { isPaused, isPending, isPlaceholderData, total } = listContext;
  const shouldRenderOffline =
    isPaused && (isPending || isPlaceholderData) && offline !== undefined && offline !== false;
  return (
    <VStack gap={1} className={className ?? ""}>
      {isPending && !isPaused ? (
        <LinearProgress />
      ) : shouldRenderOffline ? (
        offline
      ) : (
        <>
          {(render ? render(listContext) : children) || <SingleFieldList />}
          {pagination && total !== undefined ? pagination : null}
        </>
      )}
    </VStack>
  );
}

const PureReferenceArrayFieldView = genericMemo(ReferenceArrayFieldView);
