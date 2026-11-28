import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import {
  useBulkUpdateController,
  useGetResourceLabel,
  useListContext,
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
  const { selectedIds } = useListContext();
  const translate = useTranslate();
  const getResourceLabel = useGetResourceLabel();
  const undoable = mutationMode === "undoable";
  // react-admin BulkUpdateWithConfirmButton처럼 pessimistic은 onSettled에서 닫는다.
  // useUpdateMany에는 자기 onSettled가 없어 잃는 갱신이 없다.
  const confirmMutationOptions: UseUpdateManyOptions = {
    ...mutationOptions,
    onSettled: (...args) => {
      if (mutationMode === "pessimistic") setOpen(false);
      return mutationOptions?.onSettled?.(...args);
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
          onConfirm={() => {
            // optimistic은 결과를 기다리지 않고 바로 닫는다(react-admin과 같다).
            if (mutationMode !== "pessimistic") setOpen(false);
            run();
          }}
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

/** 늘 Confirm 뒤에 부른다. 기본은 pessimistic이다. react-admin은 undoable도 받지만 여기서는 pessimistic으로 바꾼다. */
export function BulkUpdateWithConfirmButton(props: BulkUpdateWithConfirmButtonProps) {
  return <BulkUpdateButton {...props} mutationMode={confirmMode(props.mutationMode)} />;
}
