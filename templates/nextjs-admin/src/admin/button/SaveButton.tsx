import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import {
  setSubmissionErrors,
  useFormIsDirty,
  useRecordFromLocation,
  useSaveContext,
  useTranslate,
  warning,
  type CreateParams,
  type RaRecord,
  type TransformData,
  type UpdateParams,
} from "ra-core";
import type { UseMutationOptions } from "@tanstack/react-query";
import { useCallback, type MouseEvent, type ReactNode } from "react";
import { useFormContext, useFormState, type FieldValues } from "react-hook-form";

export interface SaveButtonProps<RecordType extends RaRecord = RaRecord> {
  /** true면 바뀐 값이 없거나 제출 중이어도 켜 둔다. */
  alwaysEnable?: boolean;
  className?: string;
  disabled?: boolean;
  icon?: ReactNode;
  label?: string;
  mutationOptions?: UseMutationOptions<
    RecordType,
    unknown,
    CreateParams<RecordType> | UpdateParams<RecordType>
  >;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  transform?: TransformData;
  type?: "submit" | "button";
}

/** SaveContext(Edit·Create)의 save를 부른다. 서버 검증 오류는 각 필드에 붙인다. */
export function SaveButton<RecordType extends RaRecord = RaRecord>({
  alwaysEnable = false,
  className,
  disabled: disabledProp,
  icon = <Icon icon="ra:save" />,
  label = "ra.action.save",
  mutationOptions,
  onClick,
  transform,
  type = "submit",
}: SaveButtonProps<RecordType>) {
  const translate = useTranslate();
  const form = useFormContext();
  const saveContext = useSaveContext();
  const { isValidating, isSubmitting } = useFormState();
  // useFormState().isDirty와 dirtyFields가 다를 수 있어 ra-core 훅을 쓴다.
  const isDirty = useFormIsDirty();
  const recordFromLocation = useRecordFromLocation();
  const disabled = alwaysEnable
    ? false
    : disabledProp || (!isDirty && recordFromLocation == null) || isValidating || isSubmitting;

  warning(
    type === "submit" &&
      ((mutationOptions && (mutationOptions.onSuccess || mutationOptions.onError)) || transform),
    'Cannot use <SaveButton mutationOptions> props on a button of type "submit". To override the default mutation options on a particular save button, set the <SaveButton type="button"> prop, or set mutationOptions in the main view component (<Create> or <Edit>).',
  );

  const handleSubmit = useCallback(
    async (values: FieldValues) => {
      const errors = saveContext?.save
        ? await saveContext.save(values, {
            ...(mutationOptions as object),
            ...(transform ? { transform } : {}),
          })
        : undefined;
      if (errors != null) setSubmissionErrors(errors, form.setError);
    },
    [form.setError, saveContext, mutationOptions, transform],
  );

  const handleClick = async (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (type === "button") {
      // 제출 버튼이 아니므로 폼 검증을 직접 돌린다.
      event.stopPropagation();
      await form.handleSubmit(handleSubmit)(event);
    }
  };

  const displayedLabel = translate(label, { _: label });
  return (
    <Button
      className={className}
      icon={icon}
      isDisabled={disabled}
      isLoading={isSubmitting}
      label={displayedLabel}
      onClick={handleClick}
      type={type}
      variant="primary"
    />
  );
}
