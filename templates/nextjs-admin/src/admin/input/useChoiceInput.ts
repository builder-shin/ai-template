import {
  useChoices,
  useChoicesContext,
  useGetRecordRepresentation,
  useTranslate,
  type ChoicesProps,
} from "ra-core";
import type { ReactNode } from "react";

export type ChoiceInputProps = ChoicesProps & { resource?: string; source?: string };

/**
 * 선택지 입력(Radio·Checkbox·SelectArray)의 공통 부분. ChoicesContext와 선택지 글자·값을 react-admin과 같이 정한다.
 * `requiredIn`을 주면 react-admin과 같은 문구로 source·choices가 없을 때 throw한다.
 */
export function useChoiceInput(props: ChoiceInputProps, requiredIn?: string) {
  const { choices, isFetching, isLoading, isPending, resource, source } = props;
  const { optionText, optionValue = "id", disableValue = "disabled", translateChoice } = props;
  const translate = useTranslate();
  const context = useChoicesContext({
    ...(choices ? { choices } : {}),
    ...(isFetching !== undefined ? { isFetching } : {}),
    ...(isLoading !== undefined ? { isLoading } : {}),
    ...(isPending !== undefined ? { isPending } : {}),
    ...(resource ? { resource } : {}),
    ...(source ? { source } : {}),
  });
  if (requiredIn && context.source === undefined)
    throw new Error(
      `If you're not wrapping the ${requiredIn} inside a ReferenceArrayInput, you must provide the source prop`,
    );
  if (requiredIn && !context.isPending && !context.error && context.allChoices === undefined)
    throw new Error(
      `If you're not wrapping the ${requiredIn} inside a ReferenceArrayInput, you must provide the choices prop`,
    );
  const getRecordRepresentation = useGetRecordRepresentation(context.resource);
  const { getChoiceText, getChoiceValue, getDisableValue } = useChoices({
    optionText: optionText ?? (context.isFromReference ? getRecordRepresentation : "name"),
    optionValue,
    disableValue,
    translateChoice: translateChoice ?? !context.isFromReference,
  });
  const list = context.error ? [] : (context.allChoices ?? []);
  const options = list.map((choice) => ({
    value: String(getChoiceValue(choice)),
    label: getChoiceText(choice) as ReactNode,
    disabled: Boolean(getDisableValue(choice)),
  }));
  const fetchStatus = context.error
    ? {
        type: "error" as const,
        message: translate(context.error.message, { _: context.error.message }),
      }
    : undefined;
  return {
    isPending: context.isPending,
    resource: context.resource,
    source: context.source as string,
    options,
    /** 원래 형의 선택지 값이다. Astryx 문자열 값을 되돌릴 때 쓴다. */
    values: list.map((choice) => getChoiceValue(choice) as unknown),
    fetchStatus,
  };
}
