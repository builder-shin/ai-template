import { Text } from "@astryxdesign/core/Text";
import { genericMemo, useFieldValue, useLocaleState, useTranslate } from "ra-core";
import type { FieldProps } from "./TextField";

export interface NumberFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
> extends FieldProps<RecordType> {
  locales?: string | string[];
  options?: Intl.NumberFormatOptions;
  transform?: (value: unknown) => number;
}

const defaultTransform = (value: unknown) =>
  value && typeof value === "string" && !isNaN(value as unknown as number) ? +value : value;

function NumberFieldImpl<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: NumberFieldProps<RecordType>,
) {
  const { className, emptyText, locales, options, transform = defaultTransform } = props;
  const translate = useTranslate();
  const [locale] = useLocaleState();
  const raw = useFieldValue(props);
  if (raw == null) {
    return emptyText ? (
      <Text className={className ?? ""}>{translate(emptyText, { _: emptyText })}</Text>
    ) : null;
  }
  const value = transform(raw);
  return (
    <Text className={className ?? ""}>
      {/* react-admin은 locales가 없으면 브라우저 로케일을 쓰지만 여기서는 현재 ra 로케일을 쓴다. */}
      {typeof value === "number" ? value.toLocaleString(locales ?? locale, options) : String(value)}
    </Text>
  );
}

// react-admin처럼 표가 읽는 기본 정렬을 부품에 둔다.
export const NumberField = Object.assign(genericMemo(NumberFieldImpl), {
  textAlign: "right" as const,
});
