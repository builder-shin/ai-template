import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { genericMemo, getSafeUrl, useFieldValue, useTranslate } from "ra-core";
import { stopPropagation } from "./EmailField";
import type { FieldProps } from "./TextField";

export interface UrlFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
> extends FieldProps<RecordType> {
  content?: string;
  target?: string;
  rel?: string;
}

function UrlFieldImpl<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: UrlFieldProps<RecordType>,
) {
  const { className, emptyText, content, target, rel } = props;
  const value = useFieldValue(props);
  const translate = useTranslate();
  if (value == null) {
    return emptyText ? (
      <Text className={className ?? ""}>{translate(emptyText, { _: emptyText })}</Text>
    ) : null;
  }
  const href = getSafeUrl(String(value));
  // react-admin처럼 라우터를 거치지 않는 a다.
  return (
    <Link
      as="a"
      className={className ?? ""}
      {...(href ? { href } : {})}
      onClick={stopPropagation}
      {...(target ? { target } : {})}
      {...(rel ? { rel } : {})}
    >
      {content ?? String(value)}
    </Link>
  );
}

export const UrlField = genericMemo(UrlFieldImpl);
