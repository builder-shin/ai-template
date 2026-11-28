import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import {
  useCreatePath,
  useGetList,
  useResourceContext,
  useTimeout,
  useTranslate,
  type SortPayload,
} from "ra-core";
import { stopPropagation } from "../field/EmailField";
import { loadingPrimaryKey } from "../layout/keys";

export interface CountProps {
  className?: string;
  filter?: Record<string, unknown>;
  sort?: SortPayload;
  link?: boolean;
  resource?: string;
  timeout?: number;
}

/** resource의 레코드 수(getList의 total)다. link면 그 필터의 목록으로 간다. */
export function Count(props: CountProps) {
  const { className, filter, sort, link, timeout = 1000 } = props;
  const resource = useResourceContext(props);
  if (!resource) {
    throw new Error(
      "The Count component must be used inside a ResourceContext or must be passed a resource prop.",
    );
  }
  const oneSecondHasPassed = useTimeout(timeout);
  const createPath = useCreatePath();
  const translate = useTranslate();
  const { total, isPending, error } = useGetList(resource, {
    ...(filter ? { filter } : {}),
    ...(sort ? { sort } : {}),
    pagination: { perPage: 1, page: 1 },
  });
  const body = isPending ? (
    oneSecondHasPassed ? (
      <Spinner size="sm" aria-label={translate(loadingPrimaryKey)} />
    ) : (
      ""
    )
  ) : error ? (
    <Icon icon="error" color="error" size="sm" label="error" />
  ) : (
    total
  );
  const path = createPath({ resource, type: "list" });
  return link ? (
    <Link
      href={filter ? `${path}?filter=${encodeURIComponent(JSON.stringify(filter))}` : path}
      onClick={stopPropagation}
    >
      <Text hasTabularNumbers className={className ?? ""}>
        {body}
      </Text>
    </Link>
  ) : (
    <Text hasTabularNumbers className={className ?? ""}>
      {body}
    </Text>
  );
}
