import { Text } from "@astryxdesign/core/Text";
import DOMPurify, { type Config } from "dompurify";
import { genericMemo, useFieldValue, useTranslate } from "ra-core";
import type { FieldProps } from "./TextField";

/** sanitize가 문자열을 돌려주는 설정만 받는다(react-admin과 같다). */
export type PurifyOptions = Config & {
  RETURN_DOM_FRAGMENT?: false | undefined;
  RETURN_DOM?: false | undefined;
};

export interface RichTextFieldProps<
  RecordType extends Record<string, unknown> = Record<string, unknown>,
> extends FieldProps<RecordType> {
  stripTags?: boolean;
  purifyOptions?: PurifyOptions;
}

// DOMPurify는 style 값을 검사하지 않는다. 외부 자원·스크립트 URL을 실을 수 있는 값과
// CSS 이스케이프(\)로 그것을 숨긴 값은 style 속성째 버린다.
const unsafeStyle = /url\(|image(?:-set)?\(|\\/i;
if (DOMPurify.isSupported) {
  DOMPurify.addHook("uponSanitizeAttribute", (_node, data) => {
    if (data.attrName === "style" && unsafeStyle.test(data.attrValue)) data.keepAttr = false;
  });
}

function sanitize(value: unknown, purifyOptions: PurifyOptions | undefined): string {
  // DOM이 없으면(서버 렌더) DOMPurify는 원문을 그대로 돌려주므로 아무것도 그리지 않는다.
  if (!DOMPurify.isSupported) return "";
  // <style> 요소는 화면 전체의 CSS를 바꾸므로 사용자 설정과 함께 늘 막는다.
  return DOMPurify.sanitize(value as string, {
    ...purifyOptions,
    FORBID_TAGS: ["style", ...(purifyOptions?.FORBID_TAGS ?? [])],
  }) as string;
}

function RichTextFieldImpl<RecordType extends Record<string, unknown> = Record<string, unknown>>(
  props: RichTextFieldProps<RecordType>,
) {
  const { className, emptyText, stripTags = false, purifyOptions } = props;
  const value = useFieldValue(props);
  const translate = useTranslate();
  if ((value == null || value === "") && emptyText) {
    return <Text className={className ?? ""}>{translate(emptyText, { _: emptyText })}</Text>;
  }
  if (stripTags) return <Text className={className ?? ""}>{removeTags(value)}</Text>;
  return (
    <section
      className={["ra-rich-text", className].filter(Boolean).join(" ")}
      dangerouslySetInnerHTML={{ __html: sanitize(value, purifyOptions) }}
    />
  );
}

export const RichTextField = genericMemo(RichTextFieldImpl);

/** 태그를 지운 글자다. react-admin 5.15.7과 같은 문자 단위 처리이고 정규식을 쓰지 않는다. */
export const removeTags = (input: string) => {
  if (!input) return "";
  let output = "";
  let isInsideTag = false;
  for (const character of input) {
    if (character === "<") {
      isInsideTag = true;
      continue;
    }
    if (character === ">" && isInsideTag) {
      isInsideTag = false;
      continue;
    }
    if (!isInsideTag) output += character;
  }
  return output;
};
