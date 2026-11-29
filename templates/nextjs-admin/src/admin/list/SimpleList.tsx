import { Avatar } from "@astryxdesign/core/Avatar";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import {
  RecordsIterator,
  useEvent,
  useGetPathForRecord,
  useGetPathForRecordCallback,
  useGetRecordRepresentation,
  useNavigate,
  useRecordContext,
  useResourceContext,
  useTranslate,
  WithListContext,
  type Identifier,
  type RaRecord,
} from "ra-core";
import { isValidElement, type ReactNode } from "react";
import { ListNoResults } from "./ListNoResults";
import { SimpleListLoading } from "./SimpleListLoading";

export type FunctionToElement<RecordType extends RaRecord = RaRecord> = (
  record: RecordType,
  id: Identifier,
) => ReactNode;

type RowClickFunction<RecordType extends RaRecord> = (
  id: Identifier,
  resource: string,
  record: RecordType,
) => string | false | Promise<string | false>;

export interface SimpleListProps<RecordType extends RaRecord = RaRecord> {
  className?: string;
  empty?: ReactNode;
  leftAvatar?: FunctionToElement<RecordType>;
  leftIcon?: FunctionToElement<RecordType>;
  primaryText?: FunctionToElement<RecordType> | ReactNode;
  resource?: string;
  rightAvatar?: FunctionToElement<RecordType>;
  rightIcon?: FunctionToElement<RecordType>;
  rowClick?: string | RowClickFunction<RecordType> | false;
  secondaryText?: FunctionToElement<RecordType> | ReactNode;
  tertiaryText?: FunctionToElement<RecordType> | ReactNode;
  // 문맥 없이 쓸 때 넣는 값(react-admin과 같다)
  data?: RecordType[];
  isPending?: boolean;
  total?: number;
}

const defaultEmpty = <ListNoResults />;

/** 한 줄에 레코드 하나. Astryx List·ListItem이다. */
export function SimpleList<RecordType extends RaRecord = RaRecord>(
  props: SimpleListProps<RecordType>,
) {
  const { className, empty = defaultEmpty, leftAvatar, leftIcon, rightAvatar, rightIcon } = props;
  const { secondaryText, tertiaryText } = props;
  return (
    <WithListContext<RecordType>
      {...(props.data ? { data: props.data } : {})}
      {...(props.isPending != null ? { isPending: props.isPending } : {})}
      {...(props.total != null ? { total: props.total } : {})}
      loading={
        <SimpleListLoading
          {...(className ? { className } : {})}
          hasLeftAvatarOrIcon={!!leftIcon || !!leftAvatar}
          hasRightAvatarOrIcon={!!rightIcon || !!rightAvatar}
          hasSecondaryText={!!secondaryText}
          hasTertiaryText={!!tertiaryText}
        />
      }
      empty={empty ?? null}
      render={({ data }) => (
        <List {...(className ? { className } : {})}>
          <RecordsIterator<RecordType>
            {...(data ? { data } : {})}
            render={(record) => <SimpleListItem<RecordType> key={record.id} {...props} />}
          />
        </List>
      )}
    />
  );
}

function SimpleListItem<RecordType extends RaRecord>(props: SimpleListProps<RecordType>) {
  const { leftAvatar, leftIcon, primaryText, rightAvatar, rightIcon, rowClick } = props;
  const { secondaryText, tertiaryText } = props;
  const resource = useResourceContext(props);
  const record = useRecordContext<RecordType>();
  const translate = useTranslate();
  const getRecordRepresentation = useGetRecordRepresentation(resource);
  const navigate = useNavigate();
  const isFunctionLink = typeof rowClick === "function";
  // 함수가 아니면 경로를 바로 구해 href로 둔다(접근성). undefined면 ra-core가 show·edit 순으로 고른다.
  const path = useGetPathForRecord<RecordType>({
    ...(isFunctionLink ? { link: false } : rowClick !== undefined ? { link: rowClick } : {}),
    ...(resource ? { resource } : {}),
  });
  const getPathForRecord = useGetPathForRecordCallback();
  const handleClick = useEvent(async () => {
    if (typeof rowClick !== "function" || !record) return;
    const target = await getPathForRecord({
      record,
      ...(resource ? { resource } : {}),
      link: (linkRecord: RaRecord, linkResource: string) =>
        rowClick(linkRecord.id, linkResource, linkRecord as RecordType),
    });
    if (target) navigate(target);
  });
  if (!record) return null;

  const text = (value: FunctionToElement<RecordType> | ReactNode): ReactNode =>
    typeof value === "string"
      ? translate(value, { ...record, _: value })
      : isValidElement(value)
        ? value
        : typeof value === "function"
          ? (value as FunctionToElement<RecordType>)(record, record.id)
          : value;
  const avatar = (callback: FunctionToElement<RecordType>) => {
    const value = callback(record, record.id);
    if (typeof value === "string" && (value.startsWith("http") || value.startsWith("data:")))
      return <Avatar src={value} tooltip={false} />;
    // Astryx Avatar는 자식을 받지 않아 문자열은 이름(머리글자)으로, 요소는 그대로 보인다.
    return typeof value === "string" ? <Avatar name={value} tooltip={false} /> : value;
  };
  const start =
    leftIcon || leftAvatar ? (
      <>
        {leftIcon?.(record, record.id)}
        {leftAvatar && avatar(leftAvatar)}
      </>
    ) : undefined;
  const end =
    tertiaryText || rightAvatar || rightIcon ? (
      <>
        {!!tertiaryText && <Text color="secondary">{text(tertiaryText)}</Text>}
        {rightAvatar && avatar(rightAvatar)}
        {rightIcon?.(record, record.id)}
      </>
    ) : undefined;
  return (
    <ListItem
      label={primaryText ? text(primaryText) : getRecordRepresentation(record)}
      description={secondaryText ? text(secondaryText) : undefined}
      startContent={start}
      endContent={end}
      {...(isFunctionLink ? { onClick: handleClick } : path ? { href: path } : {})}
    />
  );
}
