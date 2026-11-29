import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import {
  ReferenceFieldBase,
  type ReferenceFieldBaseProps,
  useGetRecordRepresentation,
  useReferenceFieldContext,
  useTranslate,
  type LinkToType,
  type RaRecord,
  type UseReferenceFieldControllerResult,
} from "ra-core";
import type { MouseEvent, ReactNode } from "react";
import type { UseQueryOptions } from "@tanstack/react-query";
import { loadingPrimaryKey } from "../layout/keys";
import { Offline } from "../layout/Offline";
import type { FieldProps } from "./TextField";

export interface ReferenceFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
  ReferenceRecordType extends RaRecord = RaRecord,
> extends FieldProps<RecordType> {
  children?: ReactNode;
  render?: (context: UseReferenceFieldControllerResult<ReferenceRecordType>) => ReactNode;
  empty?: ReactNode;
  queryOptions?: Omit<UseQueryOptions<ReferenceRecordType[], Error>, "queryFn" | "queryKey">;
  reference: string;
  link?: LinkToType<ReferenceRecordType>;
  offline?: ReactNode;
}

const stopPropagation = (event: MouseEvent) => event.stopPropagation();
const defaultOffline = <Offline variant="inline" />;

export function ReferenceField<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
  ReferenceRecordType extends RaRecord = RaRecord,
>(props: ReferenceFieldProps<RecordType, ReferenceRecordType>) {
  const {
    children,
    render,
    emptyText,
    empty,
    className,
    offline = defaultOffline,
    ...rest
  } = props;
  const translate = useTranslate();
  const emptyNode = emptyText ? (
    <Text>{translate(emptyText, { _: emptyText })}</Text>
  ) : typeof empty === "string" ? (
    <Text>{empty && translate(empty, { _: empty })}</Text>
  ) : (
    (empty ?? null)
  );
  return (
    <ReferenceFieldBase<ReferenceRecordType>
      {...(rest as ReferenceFieldBaseProps<ReferenceRecordType>)}
      empty={emptyNode}
      offline={offline}
    >
      <ReferenceFieldView
        reference={props.reference}
        className={className}
        render={render as ReferenceFieldViewProps["render"]}
      >
        {children}
      </ReferenceFieldView>
    </ReferenceFieldBase>
  );
}

export interface ReferenceFieldViewProps {
  children?: ReactNode;
  render?: ((context: UseReferenceFieldControllerResult) => ReactNode) | undefined;
  reference: string;
  className?: string | undefined;
}

/** ReferenceField·ReferenceOneField의 화면: 링크, 대기 스피너, 오류 아이콘이다. */
export function ReferenceFieldView({
  children,
  render,
  reference,
  className,
}: ReferenceFieldViewProps) {
  const context = useReferenceFieldContext();
  const { error, link, isLoading, referenceRecord } = context;
  const getRecordRepresentation = useGetRecordRepresentation(reference);
  const translate = useTranslate();
  if (error && referenceRecord == null) {
    const message = typeof error === "string" ? error : (error as Error)?.message;
    return <Icon icon="error" color="error" size="sm" label={message} />;
  }
  if (isLoading) return <Spinner size="sm" aria-label={translate(loadingPrimaryKey)} />;
  const child = (render ? render(context) : children) || (
    <Text>{getRecordRepresentation(referenceRecord)}</Text>
  );
  return (
    <Text type="inherit" className={className ?? ""}>
      {link ? (
        <Link href={link} onClick={stopPropagation}>
          {child}
        </Link>
      ) : (
        child
      )}
    </Text>
  );
}
