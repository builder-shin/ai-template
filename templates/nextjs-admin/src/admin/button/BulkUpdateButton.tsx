import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import {
  useBulkUpdateController,
  useGetResourceLabel,
  useListContext,
  useNotify,
  useRefresh,
  useResourceContext,
  useTranslate,
  type MutationMode,
  type RaRecord,
  type UseBulkUpdateControllerParams,
  type UseUpdateManyOptions,
} from "ra-core";
import { useState, type MouseEvent, type ReactNode } from "react";
import { Confirm } from "../layout/Confirm";
import { confirmMode } from "./UpdateButton";

export interface BulkUpdateButtonProps<RecordType extends RaRecord = RaRecord> extends Omit<
  UseBulkUpdateControllerParams<RecordType>,
  "mutationMode"
> {
  className?: string;
  /** MUI와 달리 문자열만 받는다(Confirm). */
  confirmContent?: string;
  confirmTitle?: string;
  data: Partial<RecordType>;
  icon?: ReactNode;
  label?: string;
  mutationMode?: MutationMode;
  /** 확인 대화상자를 거친 실행에는 이벤트가 없다. */
  onClick?: (event?: MouseEvent) => void;
}

/** undoable이면 바로 updateMany를 부르고, 아니면 먼저 Confirm으로 묻는다. */
export function BulkUpdateButton({
  className,
  confirmContent = "ra.message.bulk_update_content",
  confirmTitle = "ra.message.bulk_update_title",
  data,
  icon = <Icon icon="ra:update" />,
  label = "ra.action.update",
  mutationMode = "undoable",
  mutationOptions,
  onClick,
  ...rest
}: BulkUpdateButtonProps) {
  const resource = useResourceContext(rest);
  const [isOpen, setOpen] = useState(false);
  const { selectedIds, onUnselectItems } = useListContext();
  const translate = useTranslate();
  const getResourceLabel = useGetResourceLabel();
  const notify = useNotify();
  const refresh = useRefresh();
  const undoable = mutationMode === "undoable";
  const { onSuccess, onError, ...otherMutationOptions } = mutationOptions ?? {};
  // 확인 모드는 onSuccess·onError를 감싸 대화상자를 닫는다. 호출 시점 onSettled는 쓰지 않는다.
  const confirmMutationOptions: UseUpdateManyOptions = {
    ...otherMutationOptions,
    onSuccess: (...args) => {
      setOpen(false);
      if (onSuccess) return onSuccess(...args);
      if (rest.onSuccess) return rest.onSuccess();
      notify(rest.successMessage ?? `resources.${resource}.notifications.updated`, {
        type: "info",
        messageArgs: {
          smart_count: selectedIds.length,
          _: translate("ra.notification.updated", { smart_count: selectedIds.length }),
        },
        undoable: false,
      });
      onUnselectItems();
    },
    onError: (...args) => {
      setOpen(false);
      if (onError) return onError(...args);
      const [error] = args;
      if (rest.onError) return rest.onError(error);
      const message = typeof error === "string" ? error : (error as Error | undefined)?.message;
      notify(message || "ra.notification.http_error", {
        type: "error",
        messageArgs: { _: message },
      });
      refresh();
    },
  };
  const { handleUpdate, isPending } = useBulkUpdateController({
    ...rest,
    mutationMode,
    ...(undoable
      ? mutationOptions
        ? { mutationOptions }
        : {}
      : { mutationOptions: confirmMutationOptions }),
  });

  const run = (event?: MouseEvent) => {
    handleUpdate(data);
    onClick?.(event);
  };
  const count = selectedIds.length;
  const options = {
    smart_count: count,
    name: translate(`resources.${resource}.forcedCaseName`, {
      smart_count: count,
      _: resource ? getResourceLabel(resource, count) : undefined,
    }),
  };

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
        variant="ghost"
      />
      {!undoable && (
        <Confirm
          isOpen={isOpen}
          loading={isPending}
          title={confirmTitle}
          content={confirmContent}
          titleTranslateOptions={options}
          contentTranslateOptions={options}
          onConfirm={() => run()}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

export type BulkUpdateWithUndoButtonProps<RecordType extends RaRecord = RaRecord> = Omit<
  BulkUpdateButtonProps<RecordType>,
  "mutationMode" | "confirmTitle" | "confirmContent"
>;

/** mutationMode를 undoable로 고정한다. */
export function BulkUpdateWithUndoButton(props: BulkUpdateWithUndoButtonProps) {
  return <BulkUpdateButton {...props} mutationMode="undoable" />;
}

export interface BulkUpdateWithConfirmButtonProps<
  RecordType extends RaRecord = RaRecord,
> extends Omit<BulkUpdateButtonProps<RecordType>, "mutationMode"> {
  mutationMode?: "pessimistic" | "optimistic";
}

/** 늘 Confirm 뒤에 부른다. 기본은 pessimistic이고 undoable은 받지 않는다. */
export function BulkUpdateWithConfirmButton(props: BulkUpdateWithConfirmButtonProps) {
  return <BulkUpdateButton {...props} mutationMode={confirmMode(props.mutationMode)} />;
}
