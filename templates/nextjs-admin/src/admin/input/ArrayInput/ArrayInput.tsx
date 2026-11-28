import { Field } from "@astryxdesign/core/Field";
import {
  ArrayInputBase,
  isRequired,
  useSourceContext,
  useTranslate,
  useTranslateLabel,
  type ArrayInputBaseProps,
  type ValidationErrorMessage,
} from "ra-core";
import { useId, useState, type ReactNode } from "react";
import { get, useFormState } from "react-hook-form";
import { Labeled } from "../../detail/Labeled";
import { LinearProgress } from "../../layout/LinearProgress";
import { useHelperText } from "../InputHelperText";
import { inputClassName } from "../useInputParts";
import { translateValidationError } from "../useInputStatus";

// 배열 자체의 검증 오류는 root에, 항목 오류는 배열 칸에 있다.
type ArrayError = { root?: { message?: ValidationErrorMessage }; message?: ValidationErrorMessage };

export interface ArrayInputProps extends ArrayInputBaseProps {
  className?: string;
  loading?: ReactNode;
  isFetching?: boolean;
  isLoading?: boolean;
  isPending?: boolean;
}

/** 레코드 안의 배열을 하위 폼 목록으로 고친다. 자식은 SimpleFormIterator 같은 반복자 하나다. */
export function ArrayInput(props: ArrayInputProps) {
  const {
    className,
    defaultValue = [],
    label,
    children,
    helperText,
    isPending,
    resource,
    source,
    validate,
  } = props;
  const finalSource = useSourceContext().getSource(source);
  const translate = useTranslate();
  const translateLabel = useTranslateLabel();
  const id = useId();
  const description = useHelperText(helperText);
  const { errors, dirtyFields, touchedFields, isSubmitted } = useFormState({ name: finalSource });
  const error: ArrayError | undefined = get(errors, finalSource);
  // react-admin과 같이 처음부터 있던 오류는 건드리거나 제출한 뒤에, 나중에 생긴 오류(trigger)는 바로 보인다.
  const [mountError] = useState(error);
  const shown =
    isSubmitted ||
    get(dirtyFields, finalSource, false) !== false ||
    get(touchedFields, finalSource, false) !== false ||
    (error !== undefined && error !== mountError);

  if (isPending)
    return (
      <Labeled label={label} {...(className ? { className } : {})}>
        <LinearProgress />
      </Labeled>
    );

  const res = resource ? { resource } : {};
  const text = translateLabel({ label, source, ...res });
  const hidden = typeof text !== "string" || text === "";
  const displayed = shown ? error : undefined;
  const message = displayed?.root?.message ?? displayed?.message;
  return (
    <Field
      label={hidden ? (translateLabel({ source, ...res }) as string) : text}
      isLabelHidden={hidden}
      isGroupLabel
      inputID={id}
      isRequired={isRequired(validate)}
      className={inputClassName(finalSource, className)}
      {...(description ? { description } : {})}
      {...(displayed
        ? {
            status: {
              type: "error" as const,
              ...(message ? { message: translateValidationError(translate, message) } : {}),
            },
          }
        : {})}
    >
      {/* 라벨은 위에서 번역한다. ArrayInputBase의 SourceContext 안이면 번역 키가 틀린다(react-admin과 같다). */}
      <ArrayInputBase {...props} defaultValue={defaultValue}>
        {children}
      </ArrayInputBase>
    </Field>
  );
}
