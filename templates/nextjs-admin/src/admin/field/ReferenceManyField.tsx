import { Text } from "@astryxdesign/core/Text";
import {
  ReferenceManyFieldBase,
  useTranslate,
  type RaRecord,
  type ReferenceManyFieldBaseProps,
} from "ra-core";
import type { ReactNode } from "react";
import { Offline } from "../layout/Offline";
import type { FieldProps } from "./TextField";

export interface ReferenceManyFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
  ReferenceRecordType extends RaRecord = RaRecord,
>
  extends
    Omit<FieldProps<RecordType>, "source">,
    ReferenceManyFieldBaseProps<RecordType, ReferenceRecordType> {
  pagination?: ReactNode;
}

const defaultOffline = <Offline variant="inline" />;

/** reference에서 target이 현재 레코드를 가리키는 레코드를 getManyReference로 읽어 목록 문맥으로 준다. */
export function ReferenceManyField<
  RecordType extends RaRecord = RaRecord,
  ReferenceRecordType extends RaRecord = RaRecord,
>(props: ReferenceManyFieldProps<RecordType, ReferenceRecordType>) {
  const translate = useTranslate();
  const {
    children,
    pagination,
    empty,
    offline = defaultOffline,
    render,
    ...controllerProps
  } = props;
  return (
    <ReferenceManyFieldBase<RecordType, ReferenceRecordType>
      {...controllerProps}
      empty={typeof empty === "string" ? <Text>{translate(empty, { _: empty })}</Text> : empty}
      render={(context) => {
        const { isPaused, isPending, isPlaceholderData } = context;
        const shouldRenderOffline =
          isPaused &&
          (isPending || isPlaceholderData) &&
          offline !== undefined &&
          offline !== false;
        return (
          <>
            {shouldRenderOffline ? offline : render ? render(context) : children}
            {pagination}
          </>
        );
      }}
    />
  );
}
