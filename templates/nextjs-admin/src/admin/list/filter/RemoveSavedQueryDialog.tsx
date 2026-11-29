import { extractValidSavedQueries, useListContext, useSavedQueries } from "ra-core";
import { isDeepEqual } from "../../core/isDeepEqual";
import { Confirm } from "../../layout/Confirm";

export interface RemoveSavedQueryDialogProps {
  open: boolean;
  onClose: () => void;
}

/** 현재 쿼리와 같은 저장 쿼리를 확인 뒤 store에서 뺀다. */
export function RemoveSavedQueryDialog({ open, onClose }: RemoveSavedQueryDialogProps) {
  const { resource, filterValues, sort, perPage, displayedFilters } = useListContext();
  const [savedQueries, setSavedQueries] = useSavedQueries(resource);

  const removeQuery = () => {
    const savedQueryToRemove = { filter: filterValues, sort, perPage, displayedFilters };
    const newSavedQueries = extractValidSavedQueries(savedQueries);
    const index = newSavedQueries.findIndex((savedQuery) =>
      isDeepEqual(savedQuery.value, savedQueryToRemove),
    );
    setSavedQueries([...newSavedQueries.slice(0, index), ...newSavedQueries.slice(index + 1)]);
    // Astryx AlertDialog는 확인 뒤 스스로 닫지 않는다.
    onClose();
  };

  return (
    <Confirm
      isOpen={open}
      title="ra.saved_queries.remove_dialog_title"
      content="ra.saved_queries.remove_message"
      onClose={onClose}
      onConfirm={removeQuery}
    />
  );
}
