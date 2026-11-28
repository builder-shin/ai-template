import { Button } from "@astryxdesign/core/Button";
import {
  useBulkDeleteController,
  useCanAccess,
  useGetResourceLabel,
  useListContext,
  useResourceContext,
  useTranslate,
  type MutationMode,
  type RaRecord,
  type UseBulkDeleteControllerParams,
} from "ra-core";
import { useState, type MouseEvent, type ReactNode } from "react";
import { Confirm } from "../layout/Confirm";

export interface BulkDeleteButtonProps<RecordType extends RaRecord = RaRecord> extends Omit<
  UseBulkDeleteControllerParams<RecordType>,
  "mutationMode"
> {
  className?: string;
  /** MUI와 달리 문자열만 받는다(Confirm). */
  confirmContent?: string;
  confirmTitle?: string;
  confirmColor?: "primary" | "warning";
  icon?: ReactNode;
  label?: string;
  mutationMode?: MutationMode;
  /** 확인 대화상자를 거친 실행에는 이벤트가 없다. */
  onClick?: (event?: MouseEvent) => void;
}

/** undoable이면 바로 지우고 알림의 실행 취소를 기다린다. 아니면 먼저 Confirm으로 묻는다. */
export function BulkDeleteButton({
  className,
  confirmContent = "ra.message.bulk_delete_content",
  confirmTitle = "ra.message.bulk_delete_title",
  confirmColor = "primary",
  icon,
  label = "ra.action.delete",
  mutationMode = "undoable",
  mutationOptions,
  onClick,
  ...rest
}: BulkDeleteButtonProps) {
  const resource = useResourceContext(rest);
  if (!resource) {
    throw new Error(
      "<BulkDeleteButton> components should be used inside a <Resource> component or provided with a resource prop.",
    );
  }
  const { canAccess, isPending: isAccessPending } = useCanAccess({ action: "delete", resource });
  const [isOpen, setOpen] = useState(false);
  const { selectedIds } = useListContext();
  const translate = useTranslate();
  const getResourceLabel = useGetResourceLabel();
  const { handleDelete, isPending } = useBulkDeleteController({
    ...rest,
    mutationMode,
    mutationOptions: {
      ...mutationOptions,
      onSettled(...args) {
        // pessimistic은 끝난 뒤(성공·실패 모두) 대화상자를 닫는다.
        if (mutationMode === "pessimistic") setOpen(false);
        mutationOptions?.onSettled?.(...args);
      },
    },
  });
  if (!canAccess || isAccessPending) return null;

  const run = (event?: MouseEvent) => {
    handleDelete();
    onClick?.(event);
  };
  const count = selectedIds.length;
  const options = {
    smart_count: count,
    name: translate(`resources.${resource}.forcedCaseName`, {
      smart_count: count,
      _: getResourceLabel(resource, count),
    }),
  };
  const undoable = mutationMode === "undoable";

  return (
    <>
      <Button
        className={className}
        icon={icon}
        isDisabled={undoable && isPending}
        label={translate(label, { _: label })}
        onClick={(event) => {
          event.stopPropagation();
          if (undoable) run(event);
          else setOpen(true);
        }}
        variant="destructive"
      />
      {!undoable && (
        <Confirm
          isOpen={isOpen}
          loading={isPending}
          title={confirmTitle}
          content={confirmContent}
          confirmColor={confirmColor}
          titleTranslateOptions={options}
          contentTranslateOptions={options}
          onConfirm={() => {
            if (mutationMode !== "pessimistic") setOpen(false);
            run();
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
