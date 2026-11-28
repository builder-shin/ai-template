import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { useTranslate } from "ra-core";

export interface ConfirmProps {
  className?: string;
  isOpen?: boolean;
  loading?: boolean;
  title: string;
  /** MUI와 달리 문자열만 받는다(Astryx AlertDialog description). */
  content: string;
  confirm?: string;
  cancel?: string;
  confirmColor?: "primary" | "warning";
  onClose: () => void;
  onConfirm: () => void;
  translateOptions?: Record<string, unknown>;
  titleTranslateOptions?: Record<string, unknown>;
  contentTranslateOptions?: Record<string, unknown>;
}

export function Confirm({
  className,
  isOpen = false,
  loading = false,
  title,
  content,
  confirm = "ra.action.confirm",
  cancel = "ra.action.cancel",
  confirmColor = "primary",
  onClose,
  onConfirm,
  translateOptions = {},
  titleTranslateOptions = translateOptions,
  contentTranslateOptions = translateOptions,
}: ConfirmProps) {
  const translate = useTranslate();
  return (
    <AlertDialog
      className={className}
      isOpen={isOpen}
      // AlertDialog는 취소 버튼을 끄는 prop이 없어 진행 중에는 닫기를 무시한다(react-admin은 취소를 끈다).
      onOpenChange={(open) => {
        if (!open && !loading) onClose();
      }}
      title={translate(title, { _: title, ...titleTranslateOptions })}
      description={translate(content, { _: content, ...contentTranslateOptions })}
      actionLabel={translate(confirm, { _: confirm })}
      cancelLabel={translate(cancel, { _: cancel })}
      actionVariant={confirmColor === "warning" ? "destructive" : "primary"}
      onAction={onConfirm}
      isActionLoading={loading}
    />
  );
}
