import { Button } from "@astryxdesign/core/Button";
import {
  useCanAccess,
  useDeleteController,
  useGetRecordRepresentation,
  useGetResourceLabel,
  useRecordContext,
  useResourceContext,
  useResourceTranslation,
  useSaveContext,
  useTranslate,
  type RaRecord,
  type UseDeleteControllerParams,
} from "ra-core";
import { isValidElement, useState, type MouseEvent, type ReactNode } from "react";
import { Confirm } from "../layout/Confirm";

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
 * react-admin DeleteWithUndoButton·DeleteWithConfirmButton을 합쳤다.
 * mutationMode는 prop → SaveContext → "undoable" 순이다. undoable이면 바로 지우고, 아니면 Confirm으로 묻는다.
 */
export function DeleteButton<RecordType extends RaRecord = RaRecord>(
  props: DeleteButtonProps<RecordType>,
) {
  const {
    className,
    confirmContent,
    confirmTitle,
    confirmColor = "primary",
    icon,
    label: labelProp,
    mutationMode: mutationModeProp,
    mutationOptions,
    onClick,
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
  const { isPending, handleDelete } = useDeleteController<RecordType>({
    ...(record ? { record } : {}),
    resource,
    redirect,
    mutationMode,
    mutationOptions: {
      ...mutationOptions,
      onSettled(...args) {
        // Astryx AlertDialog는 실행 버튼 뒤에 스스로 닫지 않는다. pessimistic은 끝난 뒤 닫는다.
        if (mutationMode === "pessimistic") setOpen(false);
        mutationOptions?.onSettled?.(...args);
      },
    },
    ...(successMessage ? { successMessage } : {}),
  });

  const translate = useTranslate();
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
  const title = useResourceTranslation({
    resourceI18nKey: `resources.${resource}.message.delete_title`,
    baseI18nKey: "ra.message.delete_title",
    options: { recordRepresentation, name, id: record?.id, ...titleTranslateOptions },
    userText: confirmTitle,
  });
  const content = useResourceTranslation({
    resourceI18nKey: `resources.${resource}.message.delete_content`,
    baseI18nKey: "ra.message.delete_content",
    options: { recordRepresentation, name, id: record?.id, ...contentTranslateOptions },
    userText: confirmContent,
  });

  if (!record || record.id == null || !canAccess || isAccessPending) return null;
  const undoable = mutationMode === "undoable";

  return (
    <>
      <Button
        className={["ra-delete-button", className].filter(Boolean).join(" ")}
        icon={icon}
        isDisabled={undoable && isPending}
        label={String(label)}
        onClick={(event) => {
          event.stopPropagation();
          if (undoable) {
            handleDelete();
            onClick?.(event);
          } else {
            event.preventDefault();
            setOpen(true);
          }
        }}
        variant="destructive"
      />
      {!undoable && (
        <Confirm
          isOpen={isOpen}
          loading={isPending}
          title={String(title)}
          content={String(content)}
          confirmColor={confirmColor}
          onConfirm={() => {
            if (mutationMode !== "pessimistic") setOpen(false);
            handleDelete();
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
