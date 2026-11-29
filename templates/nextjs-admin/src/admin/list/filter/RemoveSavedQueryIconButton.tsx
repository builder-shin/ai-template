import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { useTranslate } from "ra-core";
import { useState } from "react";
import { RemoveSavedQueryDialog } from "./RemoveSavedQueryDialog";

export interface RemoveSavedQueryIconButtonProps {
  className?: string;
}

/** 저장한 현재 쿼리를 지우는 확인 대화상자를 여는 아이콘 버튼 */
export function RemoveSavedQueryIconButton({ className }: RemoveSavedQueryIconButtonProps) {
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const translate = useTranslate();
  return (
    <>
      <IconButton
        {...(className ? { className } : {})}
        label={translate("ra.saved_queries.remove_label", { _: "Remove saved query" })}
        icon={<Icon icon="ra:remove" />}
        variant="ghost"
        size="sm"
        onClick={() => setConfirmationOpen(true)}
      />
      <RemoveSavedQueryDialog open={confirmationOpen} onClose={() => setConfirmationOpen(false)} />
    </>
  );
}
