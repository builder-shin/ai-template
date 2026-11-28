import {
  EditBase,
  getElementsFromRecords,
  InferredElement,
  useEditContext,
  useResourceContext,
  type RaRecord,
} from "ra-core";
import { useEffect, useState, type ReactNode } from "react";
import type { EditProps } from "../detail/Edit";
import { EditView } from "../detail/EditView";
import { editFieldTypes } from "./fieldTypes";
import { guessedCode } from "./guessedCode";

export interface EditGuesserProps<RecordType extends RaRecord = RaRecord> extends Omit<
  EditProps<RecordType>,
  "children"
> {
  enableLog?: boolean;
}

/** getOne 결과로 SimpleForm을 추측해 그리는 편집. 추측한 코드는 development 콘솔에 남긴다. */
export function EditGuesser<RecordType extends RaRecord = RaRecord>(
  props: EditGuesserProps<RecordType>,
) {
  const {
    resource,
    id,
    mutationMode,
    mutationOptions,
    queryOptions,
    redirect,
    transform,
    disableAuthentication,
    ...rest
  } = props;
  return (
    <EditBase<RecordType>
      {...(resource ? { resource } : {})}
      {...(id !== undefined ? { id } : {})}
      {...(mutationMode ? { mutationMode } : {})}
      {...(mutationOptions ? { mutationOptions } : {})}
      {...(queryOptions ? { queryOptions } : {})}
      {...(redirect !== undefined ? { redirect } : {})}
      {...(transform ? { transform } : {})}
      {...(disableAuthentication !== undefined ? { disableAuthentication } : {})}
    >
      <EditGuesserView<RecordType> {...rest} />
    </EditBase>
  );
}

export function EditGuesserView<RecordType extends RaRecord = RaRecord>(
  props: EditGuesserProps<RecordType>,
) {
  const resource = useResourceContext(props as { resource?: string });
  if (!resource) {
    throw new Error(
      "<EditGuesser> was called outside of a ResourceContext and without a resource prop. You must set the resource prop.",
    );
  }
  const { record } = useEditContext<RecordType>();
  const [child, setChild] = useState<ReactNode>(null);
  const { enableLog = process.env.NODE_ENV === "development", ...rest } = props;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 사유: react-admin처럼 리소스가 바뀌면 추측을 다시 한다
    setChild(null);
  }, [resource]);

  useEffect(() => {
    if (record && !child) {
      const inferredChild = new InferredElement(
        editFieldTypes.form,
        null,
        getElementsFromRecords([record], editFieldTypes),
      );
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 사유: react-admin처럼 받은 레코드로 한 번 추측해 담는다
      setChild(inferredChild.getElement());
      if (enableLog) console.log(guessedCode("Edit", resource, inferredChild.getRepresentation()));
    }
  }, [record, child, resource, enableLog]);

  return <EditView<RecordType> {...rest}>{child}</EditView>;
}
