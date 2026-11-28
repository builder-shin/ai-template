import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { useTranslate } from "ra-core";
import { useState } from "react";
import { AddSavedQueryDialog } from "./AddSavedQueryDialog";

export interface AddSavedQueryIconButtonProps {
  className?: string;
}

/** 현재 쿼리 저장 대화상자를 여는 아이콘 버튼 */
export function AddSavedQueryIconButton({ className }: AddSavedQueryIconButtonProps) {
  const [open, setOpen] = useState(false);
  const translate = useTranslate();
  return (
    <>
      <IconButton
        {...(className ? { className } : {})}
        label={translate("ra.saved_queries.new_label", { _: "Save current query..." })}
        icon={<Icon icon="ra:savedQuery" />}
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
      />
      <AddSavedQueryDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
