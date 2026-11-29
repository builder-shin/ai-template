import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import {
  useBulkDeleteController,
  useCanAccess,
  useGetResourceLabel,
  useListContext,
  useNotify,
  useRefresh,
  useResourceContext,
  useTranslate,
  type MutationMode,
  type RaRecord,
  type UseBulkDeleteControllerParams,
  type UseDeleteManyOptions,
} from "ra-core";
import { useState, type MouseEvent, type ReactNode } from "react";
import { Confirm } from "../layout/Confirm";
import { confirmMode } from "./UpdateButton";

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
  icon = <Icon icon="ra:delete" />,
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
  const { selectedIds, onUnselectItems } = useListContext();
  const translate = useTranslate();
  const getResourceLabel = useGetResourceLabel();
  const notify = useNotify();
  const refresh = useRefresh();
  const { onSuccess, onError, ...otherMutationOptions } = mutationOptions ?? {};
  // 확인을 거치는 모드는 onSuccess·onError를 감싸 대화상자를 닫는다.
  // 호출 시점 onSettled를 넣으면 useDeleteMany의 삭제 뒤 쿼리 무효화가 빠지므로 쓰지 않는다.
  const confirmMutationOptions: UseDeleteManyOptions = {
    ...otherMutationOptions,
    onSuccess: (...args) => {
      setOpen(false);
      if (onSuccess) return onSuccess(...args);
      notify(rest.successMessage ?? `resources.${resource}.notifications.deleted`, {
        type: "info",
        messageArgs: {
          smart_count: selectedIds.length,
          _: translate("ra.notification.deleted", { smart_count: selectedIds.length }),
        },
        undoable: false,
      });
      onUnselectItems(true);
    },
    onError: (...args) => {
      setOpen(false);
      if (onError) return onError(...args);
      const [error] = args;
      const message = typeof error === "string" ? error : (error as Error | undefined)?.message;
      notify(message || "ra.notification.http_error", {
        type: "error",
        messageArgs: { _: message },
      });
      refresh();
    },
  };
  const { handleDelete, isPending } = useBulkDeleteController({
    ...rest,
    mutationMode,
    ...(mutationMode === "undoable"
      ? mutationOptions
        ? { mutationOptions }
        : {}
      : { mutationOptions: confirmMutationOptions }),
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
          onConfirm={() => run()}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

export type BulkDeleteWithUndoButtonProps = Omit<
  BulkDeleteButtonProps,
  "mutationMode" | "confirmTitle" | "confirmContent" | "confirmColor"
>;

/** mutationMode를 undoable로 고정한다. */
export function BulkDeleteWithUndoButton(props: BulkDeleteWithUndoButtonProps) {
  return <BulkDeleteButton {...props} mutationMode="undoable" />;
}

export interface BulkDeleteWithConfirmButtonProps extends Omit<
  BulkDeleteButtonProps,
  "mutationMode"
> {
  mutationMode?: "pessimistic" | "optimistic";
}

/** 늘 Confirm 뒤에 지운다. 기본은 pessimistic이다. react-admin은 undoable도 받지만 여기서는 pessimistic으로 바꾼다. */
export function BulkDeleteWithConfirmButton(props: BulkDeleteWithConfirmButtonProps) {
  return <BulkDeleteButton {...props} mutationMode={confirmMode(props.mutationMode)} />;
}
