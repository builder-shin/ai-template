import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import {
  useCanAccess,
  useDeleteController,
  useGetRecordRepresentation,
  useGetResourceLabel,
  useRecordContext,
  useResourceContext,
  useResourceTranslation,
  useSaveContext,
  useNotify,
  useRedirect,
  useTranslate,
  useUnselect,
  type RaRecord,
  type UseDeleteOptions,
  type UseDeleteControllerParams,
} from "ra-core";
import { isValidElement, useState, type MouseEvent, type ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { Confirm } from "../layout/Confirm";
import { confirmMode } from "./UpdateButton";

export interface DeleteButtonProps<
  RecordType extends RaRecord = RaRecord,
> extends UseDeleteControllerParams<RecordType> {
  className?: string;
  /** MUI와 달리 문자열만 받는다(Confirm). */
  confirmContent?: string;
  confirmTitle?: string;
  confirmColor?: "primary" | "warning";
  icon?: ReactNode;
  label?: string;
  /** undoable일 때만 불린다(react-admin과 같다). */
  onClick?: (event: MouseEvent) => void;
  translateOptions?: Record<string, unknown>;
  titleTranslateOptions?: Record<string, unknown>;
  contentTranslateOptions?: Record<string, unknown>;
}

/**
 * 삭제 실행·확인 대화상자 로직. DeleteButton과 RowActions 메뉴가 함께 쓴다.
 * 권한이 없거나 레코드가 없으면 null이다. `confirm`은 메뉴 밖에 그려야 닫혀도 남는다.
 */
export function useDeleteAction<RecordType extends RaRecord = RaRecord>(
  props: DeleteButtonProps<RecordType>,
) {
  const {
    confirmContent,
    confirmTitle,
    confirmColor = "primary",
    label: labelProp,
    mutationMode: mutationModeProp,
    mutationOptions,
    redirect = "list",
    successMessage,
    translateOptions = {},
    titleTranslateOptions = translateOptions,
    contentTranslateOptions = translateOptions,
  } = props;
  const record = useRecordContext(props);
  const resource = useResourceContext(props);
  if (!resource) {
    throw new Error(
      "<DeleteButton> components should be used inside a <Resource> component or provided the resource prop.",
    );
  }
  const { canAccess, isPending: isAccessPending } = useCanAccess({
    action: "delete",
    resource,
    ...(record ? { record } : {}),
  });
  const saveContext = useSaveContext();
  const mutationMode = mutationModeProp ?? saveContext?.mutationMode ?? "undoable";
  const [isOpen, setOpen] = useState(false);
  const translate = useTranslate();
  const notify = useNotify();
  const unselect = useUnselect(resource);
  const redirectTo = useRedirect();
  // 목록 행처럼 폼 밖이면 null이다.
  const form = useFormContext();
  const { onSuccess, onError, ...otherMutationOptions } = mutationOptions ?? {};
  // react-admin DeleteWithConfirmButton처럼 onSuccess·onError를 감싸 대화상자를 닫는다.
  // 호출 시점 onSettled를 넣으면 useDelete의 삭제 뒤 쿼리 무효화가 빠지므로 쓰지 않는다.
  const confirmMutationOptions: UseDeleteOptions<RecordType> = {
    ...otherMutationOptions,
    onSuccess: (...args) => {
      setOpen(false);
      if (onSuccess) return onSuccess(...args);
      notify(successMessage ?? `resources.${resource}.notifications.deleted`, {
        type: "info",
        messageArgs: {
          smart_count: 1,
          _: translate("ra.notification.deleted", { smart_count: 1 }),
        },
        undoable: false,
      });
      if (record) unselect([record.id], true);
      // 레코드가 없어졌으니 바뀐 값 경고가 이동을 막지 않게 한다.
      form?.reset(undefined, { keepValues: true });
      redirectTo(redirect, resource);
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
    },
  };
  const { isPending, handleDelete } = useDeleteController<RecordType>({
    ...(record ? { record } : {}),
    resource,
    redirect,
    mutationMode,
    ...(mutationMode === "undoable"
      ? mutationOptions
        ? { mutationOptions }
        : {}
      : { mutationOptions: confirmMutationOptions }),
    ...(successMessage ? { successMessage } : {}),
  });

  const getRecordRepresentation = useGetRecordRepresentation(resource);
  const getResourceLabel = useGetResourceLabel();
  const representation = getRecordRepresentation(record);
  // 요소 표현은 문구에 넣을 수 없다(react-admin과 같다).
  const recordRepresentation = isValidElement(representation)
    ? `#${record?.id}`
    : String(representation);
  const name = translate(`resources.${resource}.forcedCaseName`, {
    smart_count: 1,
    _: getResourceLabel(resource, 1),
  });
  const label = useResourceTranslation({
    resourceI18nKey: `resources.${resource}.action.delete`,
    baseI18nKey: "ra.action.delete",
    options: { name, recordRepresentation },
    userText: labelProp,
  });
  // 확인 문구는 Confirm이 한 번만 번역한다. 키·옵션 고르기는 ra-core useResourceTranslation과 같다.
  const confirmText = (
    userText: string | undefined,
    kind: "title" | "content",
    extra: Record<string, unknown>,
  ) => {
    const options = { recordRepresentation, name, id: record?.id, ...extra };
    return userText !== undefined
      ? { text: userText, options }
      : {
          text: `resources.${resource}.message.delete_${kind}`,
          options: { ...options, _: translate(`ra.message.delete_${kind}`, options) },
        };
  };
  const title = confirmText(confirmTitle, "title", titleTranslateOptions);
  const content = confirmText(confirmContent, "content", contentTranslateOptions);

  if (!record || record.id == null || !canAccess || isAccessPending) return null;
  const undoable = mutationMode === "undoable";

  return {
    label: String(label),
    undoable,
    isDisabled: undoable && isPending,
    /** undoable이면 바로 지우고, 아니면 확인 대화상자를 연다. */
    start: () => (undoable ? handleDelete() : setOpen(true)),
    confirm: undoable ? null : (
      <Confirm
        isOpen={isOpen}
        loading={isPending}
        title={title.text}
        content={content.text}
        titleTranslateOptions={title.options}
        contentTranslateOptions={content.options}
        confirmColor={confirmColor}
        onConfirm={handleDelete}
        onClose={() => setOpen(false)}
      />
    ),
  };
}

/**
 * react-admin DeleteWithUndoButton·DeleteWithConfirmButton을 합쳤다.
 * mutationMode는 prop → SaveContext → "undoable" 순이다. undoable이면 바로 지우고, 아니면 Confirm으로 묻는다.
 */
export function DeleteButton<RecordType extends RaRecord = RaRecord>(
  props: DeleteButtonProps<RecordType>,
) {
  const { className, icon = <Icon icon="ra:delete" />, onClick } = props;
  const action = useDeleteAction<RecordType>(props);
  if (!action) return null;
  return (
    <>
      <Button
        className={["ra-delete-button", className].filter(Boolean).join(" ")}
        icon={icon}
        isDisabled={action.isDisabled}
        label={action.label}
        onClick={(event) => {
          event.stopPropagation();
          if (!action.undoable) event.preventDefault();
          action.start();
          if (action.undoable) onClick?.(event);
        }}
        variant="destructive"
      />
      {action.confirm}
    </>
  );
}

export type DeleteWithUndoButtonProps<RecordType extends RaRecord = RaRecord> = Omit<
  DeleteButtonProps<RecordType>,
  "mutationMode" | "confirmTitle" | "confirmContent" | "confirmColor"
>;

/** mutationMode를 undoable로 고정한다. */
export function DeleteWithUndoButton<RecordType extends RaRecord = RaRecord>(
  props: DeleteWithUndoButtonProps<RecordType>,
) {
  return <DeleteButton<RecordType> {...props} mutationMode="undoable" />;
}

export interface DeleteWithConfirmButtonProps<RecordType extends RaRecord = RaRecord> extends Omit<
  DeleteButtonProps<RecordType>,
  "mutationMode"
> {
  mutationMode?: "pessimistic" | "optimistic";
}

/** 늘 Confirm 뒤에 지운다. 기본은 pessimistic이다. react-admin은 undoable도 받지만 여기서는 pessimistic으로 바꾼다. */
export function DeleteWithConfirmButton<RecordType extends RaRecord = RaRecord>(
  props: DeleteWithConfirmButtonProps<RecordType>,
) {
  return <DeleteButton<RecordType> {...props} mutationMode={confirmMode(props.mutationMode)} />;
}
