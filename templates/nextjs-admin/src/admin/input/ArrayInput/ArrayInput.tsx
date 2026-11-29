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
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { get, useFormContext } from "react-hook-form";
import { isDeepEqual } from "../../core/isDeepEqual";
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
  // react-admin 5.15.7과 같다. 첫 콜백 뒤에 생긴(또는 남은) 오류는 건드리지 않아도 보인다(trigger 등).
  const { subscribe } = useFormContext();
  const initialCallbackHandled = useRef(false);
  const [{ error, hasBeenInteractedWith, isSubmitted }, setState] = useState<{
    error: ArrayError | undefined;
    hasBeenInteractedWith: boolean;
    isSubmitted: boolean;
  }>({ error: undefined, hasBeenInteractedWith: false, isSubmitted: false });
  useEffect(
    () =>
      subscribe({
        formState: { dirtyFields: true, errors: true, isSubmitted: true, touchedFields: true },
        callback: ({ dirtyFields, errors, isSubmitted, touchedFields }) => {
          const isInitialCallback = !initialCallbackHandled.current;
          initialCallbackHandled.current = true;
          const error: ArrayError | undefined = get(errors ?? {}, finalSource);
          const next = {
            error,
            hasBeenInteractedWith:
              get(dirtyFields ?? {}, finalSource, false) !== false ||
              get(touchedFields ?? {}, finalSource, false) !== false ||
              (!isInitialCallback && error !== undefined),
            isSubmitted: !!isSubmitted,
          };
          setState((previous) => (isDeepEqual(previous, next) ? previous : next));
        },
      }),
    [finalSource, subscribe],
  );
  const shown = hasBeenInteractedWith || isSubmitted;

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
