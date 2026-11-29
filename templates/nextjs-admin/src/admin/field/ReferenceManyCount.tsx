import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import {
  ReferenceManyCountBase,
  useCreatePath,
  useRecordContext,
  useTranslate,
  type RaRecord,
  type ReferenceManyCountBaseProps,
} from "ra-core";
import { loadingPrimaryKey } from "../layout/keys";
import { Offline } from "../layout/Offline";
import { stopPropagation } from "./EmailField";
import type { FieldProps } from "./TextField";

export interface ReferenceManyCountProps<RecordType extends RaRecord = RaRecord>
  extends Omit<FieldProps<RecordType>, "source">, Omit<ReferenceManyCountBaseProps, "record"> {
  link?: boolean;
}

const defaultOffline = <Offline variant="inline" />;

/** target이 현재 레코드를 가리키는 reference 레코드 수다. link면 그 필터의 목록으로 간다. */
export function ReferenceManyCount<RecordType extends RaRecord = RaRecord>(
  props: ReferenceManyCountProps<RecordType>,
) {
  const {
    className,
    reference,
    target,
    filter,
    link,
    source = "id",
    offline = defaultOffline,
  } = props;
  const record = useRecordContext(props);
  const createPath = useCreatePath();
  const translate = useTranslate();
  const body = (
    <ReferenceManyCountBase
      {...(props as ReferenceManyCountBaseProps)}
      loading={<Spinner size="sm" aria-label={translate(loadingPrimaryKey)} />}
      error={<Icon icon="error" color="error" size="sm" label="error" />}
      offline={offline}
    />
  );
  return (
    <Text hasTabularNumbers className={className ?? ""}>
      {link && record ? (
        <Link
          href={`${createPath({ resource: reference, type: "list" })}?filter=${encodeURIComponent(
            JSON.stringify({
              ...(filter || {}),
              [target]: source
                .split(".")
                .reduce<unknown>(
                  (value, key) => (value as Record<string, unknown> | undefined)?.[key],
                  record,
                ),
            }),
          )}`}
          onClick={stopPropagation}
        >
          {body}
        </Link>
      ) : (
        body
      )}
    </Text>
  );
}
ReferenceManyCount.textAlign = "right" as const;
