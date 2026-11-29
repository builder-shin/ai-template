import { Text } from "@astryxdesign/core/Text";
import {
  ReferenceOneFieldBase,
  useTranslate,
  type LinkToType,
  type RaRecord,
  type SortPayload,
  type UseReferenceResult,
} from "ra-core";
import type { ReactNode } from "react";
import type { UseQueryOptions } from "@tanstack/react-query";
import { ReferenceFieldView, type ReferenceFieldViewProps } from "./ReferenceField";
import { Offline } from "../layout/Offline";
import type { FieldProps } from "./TextField";

export interface ReferenceOneFieldProps<
  RecordType extends RaRecord = RaRecord,
  ReferenceRecordType extends RaRecord = RaRecord,
> extends Omit<FieldProps<RecordType>, "source" | "emptyText"> {
  children?: ReactNode;
  render?: (record: UseReferenceResult<ReferenceRecordType>) => ReactNode;
  reference: string;
  target: string;
  sort?: SortPayload;
  source?: string;
  filter?: Record<string, unknown>;
  link?: LinkToType<ReferenceRecordType>;
  emptyText?: ReactNode;
  empty?: ReactNode;
  offline?: ReactNode;
  queryOptions?: Omit<
    UseQueryOptions<{ data: ReferenceRecordType[]; total: number }>,
    "queryKey"
  > & { meta?: unknown };
}

const defaultOffline = <Offline variant="inline" />;

/** target이 현재 레코드를 가리키는 첫 reference 레코드를 보인다(1:1 관계). */
export function ReferenceOneField<
  RecordType extends RaRecord = RaRecord,
  ReferenceRecordType extends RaRecord = RaRecord,
>(props: ReferenceOneFieldProps<RecordType, ReferenceRecordType>) {
  const {
    children,
    render,
    reference,
    emptyText,
    empty,
    className,
    offline = defaultOffline,
  } = props;
  const translate = useTranslate();
  const emptyNode = emptyText ? (
    typeof emptyText === "string" ? (
      <Text>{translate(emptyText, { _: emptyText })}</Text>
    ) : (
      emptyText
    )
  ) : typeof empty === "string" ? (
    <Text>{empty && translate(empty, { _: empty })}</Text>
  ) : (
    (empty ?? null)
  );
  return (
    <ReferenceOneFieldBase<RecordType, ReferenceRecordType>
      {...props}
      source={props.source ?? "id"}
      empty={emptyNode}
      offline={offline}
    >
      <ReferenceFieldView
        reference={reference}
        className={className}
        render={render as ReferenceFieldViewProps["render"]}
      >
        {children}
      </ReferenceFieldView>
    </ReferenceOneFieldBase>
  );
}
ReferenceOneField.sortable = false;
