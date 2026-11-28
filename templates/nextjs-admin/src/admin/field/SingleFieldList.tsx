import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Token } from "@astryxdesign/core/Token";
import {
  RecordContextProvider,
  useCreatePath,
  useGetRecordRepresentation,
  useListContextWithProps,
  useRecordContext,
  useResourceContext,
  type RaRecord,
} from "ra-core";
import type { ComponentProps, ReactNode } from "react";
import { LinearProgress } from "../layout/LinearProgress";
import { stopPropagation } from "./EmailField";

export interface SingleFieldListProps<RecordType extends RaRecord = RaRecord> {
  className?: string;
  empty?: ReactNode;
  linkType?: string | false;
  children?: ReactNode;
  data?: RecordType[];
  total?: number;
  gap?: ComponentProps<typeof HStack>["gap"];
  resource?: string;
}

/** 레코드마다 자식(기본은 레코드 대표 문구의 칩)을 가로로 늘어놓는다. */
export function SingleFieldList<RecordType extends RaRecord = RaRecord>(
  props: SingleFieldListProps<RecordType>,
) {
  const { className, children, empty, linkType = "edit", gap = 1 } = props;
  const { data, total, isPending } = useListContextWithProps(props);
  const resource = useResourceContext(props);
  const createPath = useCreatePath();

  if (isPending === true) return <LinearProgress />;
  if (data == null || data.length === 0 || total === 0) return empty ?? null;

  return (
    <HStack gap={gap} wrap="wrap" className={className ?? ""}>
      {data.map((record, rowIndex) => {
        const path = linkType
          ? createPath({ resource: resource ?? "", type: linkType, id: record.id })
          : false;
        const child = children || <DefaultChild resource={resource} />;
        return (
          <RecordContextProvider value={record} key={record.id ?? `row${rowIndex}`}>
            {path ? (
              <Link href={path} onClick={stopPropagation}>
                {child}
              </Link>
            ) : (
              child
            )}
          </RecordContextProvider>
        );
      })}
    </HStack>
  );
}

function DefaultChild({ resource }: { resource: string | undefined }) {
  const record = useRecordContext();
  const getRecordRepresentation = useGetRecordRepresentation(resource);
  const representation = getRecordRepresentation(record);
  // Token은 문자열 라벨만 받으므로 요소·함수 결과는 ra의 RecordRepresentation처럼 노드 그대로 그린다.
  return typeof representation === "string" || typeof representation === "number" ? (
    <Token size="sm" label={String(representation)} />
  ) : (
    representation
  );
}
