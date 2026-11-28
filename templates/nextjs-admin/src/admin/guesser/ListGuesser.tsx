import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import {
  getElementsFromRecords,
  InferredElement,
  ListBase,
  useListContext,
  useLocation,
  usePrevious,
  useResourceContext,
  useTranslate,
  type RaRecord,
} from "ra-core";
import { useEffect, useState, type ReactNode } from "react";
import type { ListProps } from "../list/List";
import { ListView, type ListViewProps } from "../list/ListView";
import { listFieldTypes } from "./fieldTypes";
import { guessedCode } from "./guessedCode";

export type ListGuesserProps<RecordType extends RaRecord = RaRecord> = Omit<
  ListProps<RecordType>,
  "children"
> & { enableLog?: boolean };

export type ListGuesserViewProps = Omit<ListViewProps, "children"> & { enableLog?: boolean };

/**
 * getList 결과로 DataTable을 추측해 그리는 목록. 추측한 코드는 development 콘솔에 남긴다.
 * react-admin처럼 queryOptions는 받지 않고 리소스가 같을 때만 이전 데이터를 유지한다.
 */
export function ListGuesser<RecordType extends RaRecord = RaRecord>(
  props: ListGuesserProps<RecordType>,
) {
  const {
    debounce,
    disableAuthentication,
    disableSyncWithLocation,
    empty,
    exporter,
    filter,
    filterDefaultValues,
    perPage,
    queryOptions: _queryOptions,
    resource,
    sort,
    ...rest
  } = props;
  // 목록 인자가 바뀌면 다시 그려 정렬 등이 반영되게 한다(react-admin과 같다).
  useLocation();
  const resourceFromContext = useResourceContext(props);
  const previousResource = usePrevious(resourceFromContext) as string | undefined;
  const keepPreviousData = previousResource === resourceFromContext;
  return (
    <ListBase<RecordType>
      {...(debounce !== undefined ? { debounce } : {})}
      {...(disableAuthentication !== undefined ? { disableAuthentication } : {})}
      {...(disableSyncWithLocation !== undefined ? { disableSyncWithLocation } : {})}
      empty={empty === undefined ? <ListGuesserEmpty /> : empty}
      {...(exporter !== undefined ? { exporter } : {})}
      {...(filter ? { filter } : {})}
      {...(filterDefaultValues ? { filterDefaultValues } : {})}
      {...(perPage !== undefined ? { perPage } : {})}
      queryOptions={{
        placeholderData: (previousData) => (keepPreviousData ? previousData : undefined),
      }}
      {...(resource ? { resource } : {})}
      {...(sort ? { sort } : {})}
    >
      <ListGuesserView {...(rest as ListGuesserViewProps)} />
    </ListBase>
  );
}

export function ListGuesserView(props: ListGuesserViewProps) {
  const { data } = useListContext();
  const resource = useResourceContext();
  const [child, setChild] = useState<ReactNode>(null);
  const { enableLog = process.env.NODE_ENV === "development", ...rest } = props;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 사유: react-admin처럼 리소스가 바뀌면 추측을 다시 한다
    setChild(null);
  }, [resource]);

  useEffect(() => {
    if (data && data.length > 0 && !child) {
      const inferredChild = new InferredElement(
        listFieldTypes.table,
        null,
        getElementsFromRecords(data, listFieldTypes),
      );
      const inferredChildElement = inferredChild.getElement();
      const representation = inferredChild.getRepresentation();
      if (!resource) throw new Error("Cannot use <ListGuesser> outside of a ResourceContext");
      if (!inferredChildElement || !representation) return;
      // 추측은 첫 데이터에서 한 번만 한다(react-admin과 같다).
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 사유: react-admin처럼 받은 데이터로 한 번 추측해 담는다
      setChild(inferredChildElement);
      if (enableLog) console.log(guessedCode("List", resource, representation));
    }
  }, [data, child, resource, enableLog]);

  return <ListView {...rest}>{child}</ListView>;
}

interface ListGuesserEmptyProps {
  className?: string;
}

/** 데이터가 없을 때 dataProvider를 확인하라는 안내 */
function ListGuesserEmpty({ className }: ListGuesserEmptyProps) {
  const translate = useTranslate();
  return (
    <EmptyState
      className={["RaListGuesserEmpty-root", className].filter(Boolean).join(" ")}
      headingLevel={4}
      icon={<Icon icon="ra:inbox" size="lg" color="disabled" />}
      title={translate("ra.guesser.empty.title", { _: "No data to display" })}
      description={translate("ra.guesser.empty.message", { _: "Please check your data provider" })}
    />
  );
}
