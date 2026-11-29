import { Text } from "@astryxdesign/core/Text";
import { genericMemo, useFieldValue, useLocaleState, useTranslate } from "ra-core";
import type { FieldProps } from "./TextField";

export interface DateFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
> extends FieldProps<RecordType> {
  locales?: Intl.LocalesArgument;
  options?: Intl.DateTimeFormatOptions;
  showTime?: boolean;
  showDate?: boolean;
  transform?: (value: unknown) => Date | undefined;
}

const defaultTransform = (value: unknown) =>
  value instanceof Date
    ? value
    : typeof value === "string" || typeof value === "number"
      ? new Date(value)
      : undefined;

function DateFieldImpl<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: DateFieldProps<RecordType>,
) {
  const {
    className,
    emptyText,
    locales: localesProp,
    options,
    showTime = false,
    showDate = true,
    transform = defaultTransform,
  } = props;
  const translate = useTranslate();
  const [locale] = useLocaleState();
  if (!showTime && !showDate) {
    throw new Error("<DateField> cannot have showTime and showDate false at the same time");
  }
  const value = useFieldValue(props);
  if (value == null || value === "") {
    return emptyText ? (
      <Text className={className ?? ""}>{translate(emptyText, { _: emptyText })}</Text>
    ) : null;
  }
  // react-admin은 locales가 없으면 브라우저 로케일을 쓰지만 여기서는 현재 ra 로케일을 쓴다.
  const locales = localesProp ?? locale;
  const date = transform(value);
  let dateString = "";
  if (date) {
    if (showTime && showDate) dateString = date.toLocaleString(locales, options);
    else if (showDate)
      dateString = date.toLocaleDateString(
        locales,
        options ??
          (typeof value === "string" && value.length <= 10 ? { timeZone: "UTC" } : undefined),
      );
    else dateString = date.toLocaleTimeString(locales, options);
  }
  return <Text className={className ?? ""}>{dateString}</Text>;
}

export const DateField = genericMemo(DateFieldImpl);
