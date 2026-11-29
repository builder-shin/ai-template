import {
  useDataTableCallbacksContext,
  useDataTableConfigContext,
  type Identifier,
  type RaRecord,
} from "ra-core";
import { useMemo } from "react";

export interface DatagridContextValue {
  expandSingle?: boolean | undefined;
  isRowExpandable?: ((record: RaRecord) => boolean) | undefined;
  isRowSelectable?: ((record: RaRecord) => boolean) | undefined;
  onToggleItem?: ((id: Identifier, event: unknown) => void) | undefined;
}

/**
 * Datagrid 안의 펼침·선택 설정. Datagrid가 그리는 DataTable 문맥에서 만든다.
 * props의 isRowExpandable이 있으면 그것을 쓴다(react-admin과 같다).
 */
export function useDatagridContext(props?: {
  isRowExpandable?: (record: RaRecord) => boolean;
}): DatagridContextValue {
  const { expandSingle } = useDataTableConfigContext();
  const { handleToggleItem, isRowExpandable, isRowSelectable } = useDataTableCallbacksContext();
  const ownExpandable = props?.isRowExpandable;
  return useMemo(
    () => ({
      expandSingle,
      isRowExpandable: ownExpandable ?? isRowExpandable,
      isRowSelectable,
      onToggleItem: handleToggleItem,
    }),
    [expandSingle, ownExpandable, isRowExpandable, isRowSelectable, handleToggleItem],
  );
}
