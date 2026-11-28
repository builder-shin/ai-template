import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { genericMemo, useFieldValue, useTranslate } from "ra-core";
import type { MouseEvent } from "react";
import type { FieldProps } from "./TextField";

export type EmailFieldProps<RecordType extends Record<string, unknown> = Record<string, unknown>> =
  FieldProps<RecordType>;

export const stopPropagation = (event: MouseEvent) => event.stopPropagation();

function EmailFieldImpl<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: EmailFieldProps<RecordType>,
) {
  const { className, emptyText } = props;
  const value = useFieldValue(props);
  const translate = useTranslate();
  if (value == null) {
    return emptyText ? (
      <Text className={className ?? ""}>{translate(emptyText, { _: emptyText })}</Text>
    ) : null;
  }
  // react-admin처럼 라우터를 거치지 않는 a다.
  return (
    <Link as="a" className={className ?? ""} href={`mailto:${value}`} onClick={stopPropagation}>
      {String(value)}
    </Link>
  );
}

export const EmailField = genericMemo(EmailFieldImpl);
