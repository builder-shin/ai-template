import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import {
  useGetRecordRepresentation,
  useGetResourceLabel,
  useNotify,
  useRecordContext,
  useRedirect,
  useResourceContext,
  useResourceTranslation,
  useTranslate,
  useUpdateController,
  type MutationMode,
  type RaRecord,
  type UseUpdateControllerParams,
  type UseUpdateOptions,
} from "ra-core";
import { isValidElement, useState, type MouseEvent, type ReactNode } from "react";
import { Confirm } from "../layout/Confirm";

export interface UpdateButtonProps<RecordType extends RaRecord = RaRecord> extends Omit<
  UseUpdateControllerParams<RecordType>,
  "mutationMode"
> {
  className?: string;
  /** MUI와 달리 문자열만 받는다(Confirm). */
  confirmContent?: string;
  confirmTitle?: string;
  contentTranslateOptions?: Record<string, unknown>;
  data: Partial<RecordType>;
  icon?: ReactNode;
  label?: string;
  mutationMode?: MutationMode;
  onClick?: (event?: MouseEvent) => void;
  titleTranslateOptions?: Record<string, unknown>;
}

/**
 * react-admin UpdateWithUndoButton·UpdateWithConfirmButton을 합쳤다.
 * undoable이면 바로 update를 부르고, 아니면 Confirm 뒤에 부른다.
 */
export function UpdateButton<RecordType extends RaRecord = RaRecord>(
  props: UpdateButtonProps<RecordType>,
) {
  const {
    className,
    confirmContent,
    confirmTitle,
    contentTranslateOptions = {},
    data,
    icon = <Icon icon="ra:update" />,
    label: labelProp,
    mutationMode = "undoable",
    mutationOptions,
    onClick,
    redirect = false,
    successMessage,
    titleTranslateOptions = {},
  } = props;
  const record = useRecordContext(props);
  const resource = useResourceContext(props);
  const [isOpen, setOpen] = useState(false);
  const translate = useTranslate();
  const notify = useNotify();
  const redirectTo = useRedirect();
  const undoable = mutationMode === "undoable";
  const { onSuccess, onError, ...otherMutationOptions } = mutationOptions ?? {};
  // DeleteButton과 같이 onSuccess·onError를 감싸 대화상자를 닫는다.
  // 호출 시점 onSettled로 닫지 않아 훅의 쿼리 갱신이 그대로 남는다(M1 Task 12 판정).
  const confirmMutationOptions: UseUpdateOptions<RecordType> = {
    ...otherMutationOptions,
    onSuccess: (...args) => {
      setOpen(false);
      if (onSuccess) return onSuccess(...args);
      notify(successMessage ?? `resources.${resource}.notifications.updated`, {
        type: "info",
        messageArgs: {
          smart_count: 1,
          _: translate("ra.notification.updated", { smart_count: 1 }),
        },
        undoable: false,
      });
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
  const { handleUpdate, isPending } = useUpdateController<RecordType>({
    ...(record ? { record } : {}),
    ...(resource ? { resource } : {}),
    redirect,
    mutationMode,
    ...(successMessage ? { successMessage } : {}),
    ...(undoable
      ? mutationOptions
        ? { mutationOptions }
        : {}
      : { mutationOptions: confirmMutationOptions }),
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
    _: resource ? getResourceLabel(resource, 1) : undefined,
  });
  const label = useResourceTranslation({
    resourceI18nKey: `resources.${resource}.action.update`,
    baseI18nKey: "ra.action.update",
    options: { name, recordRepresentation },
    userText: labelProp,
  });
  // 확인 문구는 Confirm이 한 번만 번역한다. 키 고르기는 react-admin useResourceTranslation과 같다.
  const confirmText = (userText: string | undefined, kind: "title" | "content", extra: object) => {
    const options = { recordRepresentation, name, id: record?.id, smart_count: 1, ...extra };
    return userText !== undefined
      ? { text: userText, options }
      : {
          text: `resources.${resource}.message.bulk_update_${kind}`,
          options: { ...options, _: translate(`ra.message.bulk_update_${kind}`, options) },
        };
  };
  const title = confirmText(confirmTitle, "title", titleTranslateOptions);
  const content = confirmText(confirmContent, "content", contentTranslateOptions);

  const run = (event?: MouseEvent) => {
    handleUpdate(data);
    onClick?.(event);
  };

  return (
    <>
      <Button
        className={className}
        icon={icon}
        isDisabled={undoable && isPending}
        label={String(label)}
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
          title={title.text}
          content={content.text}
          titleTranslateOptions={title.options}
          contentTranslateOptions={content.options}
          onConfirm={() => run()}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

export type UpdateWithUndoButtonProps<RecordType extends RaRecord = RaRecord> = Omit<
  UpdateButtonProps<RecordType>,
  "mutationMode" | "confirmTitle" | "confirmContent"
>;

/** mutationMode를 undoable로 고정한다. */
export function UpdateWithUndoButton<RecordType extends RaRecord = RaRecord>(
  props: UpdateWithUndoButtonProps<RecordType>,
) {
  return <UpdateButton<RecordType> {...props} mutationMode="undoable" />;
}

export interface UpdateWithConfirmButtonProps<RecordType extends RaRecord = RaRecord> extends Omit<
  UpdateButtonProps<RecordType>,
  "mutationMode"
> {
  mutationMode?: "pessimistic" | "optimistic";
}

/** 늘 Confirm 뒤에 부른다. 기본은 pessimistic이고 undoable은 받지 않는다(react-admin 타입과 같다). */
export function UpdateWithConfirmButton<RecordType extends RaRecord = RaRecord>(
  props: UpdateWithConfirmButtonProps<RecordType>,
) {
  return <UpdateButton<RecordType> {...props} mutationMode={confirmMode(props.mutationMode)} />;
}

/** 확인 래퍼의 mutationMode. optimistic만 그대로 두고 나머지는 pessimistic이다. */
export const confirmMode = (mode: unknown) =>
  mode === "optimistic" ? ("optimistic" as const) : ("pessimistic" as const);
