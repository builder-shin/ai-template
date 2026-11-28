import {
  getElementsFromRecords,
  InferredElement,
  ShowBase,
  useResourceContext,
  useShowContext,
  type RaRecord,
} from "ra-core";
import { useEffect, useState, type ReactNode } from "react";
import type { ShowProps } from "../detail/Show";
import { ShowView } from "../detail/ShowView";
import { showFieldTypes } from "./fieldTypes";
import { guessedCode } from "./guessedCode";

export type ShowGuesserProps<RecordType extends RaRecord = RaRecord> = Omit<
  ShowProps<RecordType>,
  "children"
> & { enableLog?: boolean };

/** getOne 결과로 SimpleShowLayout을 추측해 그리는 상세. 추측한 코드는 development 콘솔에 남긴다. */
export function ShowGuesser<RecordType extends RaRecord = RaRecord>({
  id,
  queryOptions,
  resource,
  ...rest
}: ShowGuesserProps<RecordType>) {
  return (
    <ShowBase<RecordType>
      {...(id !== undefined ? { id } : {})}
      {...(resource ? { resource } : {})}
      {...(queryOptions ? { queryOptions } : {})}
    >
      <ShowGuesserView<RecordType> {...rest} />
    </ShowBase>
  );
}

export function ShowGuesserView<RecordType extends RaRecord = RaRecord>(
  props: ShowGuesserProps<RecordType>,
) {
  const resource = useResourceContext(props);
  if (!resource) {
    throw new Error(
      "<ShowGuesser> was called outside of a ResourceContext and without a resource prop. You must set the resource prop.",
    );
  }
  const { record } = useShowContext<RecordType>();
  const [child, setChild] = useState<ReactNode>(null);
  const { enableLog = process.env.NODE_ENV === "development", ...rest } = props;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 사유: react-admin처럼 리소스가 바뀌면 추측을 다시 한다
    setChild(null);
  }, [resource]);

  useEffect(() => {
    if (record && !child) {
      const inferredChild = new InferredElement(
        showFieldTypes.show,
        null,
        getElementsFromRecords([record], showFieldTypes),
      );
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 사유: react-admin처럼 받은 레코드로 한 번 추측해 담는다
      setChild(inferredChild.getElement());
      if (enableLog) console.log(guessedCode("Show", resource, inferredChild.getRepresentation()));
    }
  }, [record, child, resource, enableLog]);

  return <ShowView<RecordType> {...rest}>{child}</ShowView>;
}
