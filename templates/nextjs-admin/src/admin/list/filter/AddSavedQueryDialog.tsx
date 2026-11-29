import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
import { extractValidSavedQueries, useListContext, useSavedQueries, useTranslate } from "ra-core";
import { useState } from "react";

export interface AddSavedQueryDialogProps {
  open: boolean;
  onClose: () => void;
}

/** 현재 filter·sort·perPage·displayedFilters를 이름을 붙여 store에 더한다. */
export function AddSavedQueryDialog({ open, onClose }: AddSavedQueryDialogProps) {
  const translate = useTranslate();
  const { resource, filterValues, displayedFilters, sort, perPage } = useListContext();
  const [savedQueries, setSavedQueries] = useSavedQueries(resource);
  const [queryName, setQueryName] = useState("");

  const addQuery = () => {
    const newSavedQuery = {
      label: queryName,
      value: { filter: filterValues, sort, perPage, displayedFilters },
    };
    setSavedQueries(extractValidSavedQueries(savedQueries).concat(newSavedQuery));
    setQueryName("");
    onClose();
  };

  return (
    <Dialog isOpen={open} onOpenChange={(isOpen) => isOpen || onClose()} purpose="form">
      <VStack gap={4}>
        <DialogHeader
          title={translate("ra.saved_queries.new_dialog_title", { _: "Save current query as" })}
          hasDivider={false}
        />
        <TextInput
          label={translate("ra.saved_queries.query_name", { _: "Query name" })}
          value={queryName}
          onChange={setQueryName}
          // react-admin은 form submit으로 Enter에 저장한다.
          onEnter={addQuery}
          hasAutoFocus
          width="100%"
        />
        <HStack gap={2} hAlign="end">
          <Button label={translate("ra.action.cancel")} variant="ghost" onClick={onClose} />
          <Button label={translate("ra.action.save")} variant="primary" onClick={addQuery} />
        </HStack>
      </VStack>
    </Dialog>
  );
}
