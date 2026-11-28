import { Text } from "@astryxdesign/core/Text";
import DOMPurify, { type Config, type UponSanitizeAttributeHook } from "dompurify";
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

// 저장된 HTML은 신뢰하지 않는다. DOMPurify 기본값 위에 아래를 더 막는다(react-admin보다 엄격하다).
// - style: 화면 전체 CSS를 바꾼다. form 계열: 관리자 화면 위의 가짜 로그인 폼이 된다.
const forbiddenTags = [
  "style",
  "form",
  "input",
  "button",
  "select",
  "textarea",
  "option",
  "fieldset",
];
// - style 속성: 금지 목록으로는 덮개(outline·box-shadow·음수 margin·border…)를 다 막지 못한다.
//   Tiptap 확장(D7)이 내는 선언만 남기고 나머지는 모두 버린다. 넘침은 rich-text.css의 containment가 자른다.
const allowedStyleProperties = [
  "color",
  "background-color",
  "text-align",
  "font-weight",
  "font-style",
  "text-decoration",
  "text-decoration-line",
  "font-size",
  "font-family",
];
// - 값에 CSS URL(url()·image()·image-set())이나 그것을 숨기는 이스케이프(\)·주석이 있으면 속성째 버린다.
const unsafeStyle = /url\(|image(?:-set)?\(|\\|\/\*/i;

const filterStyle: UponSanitizeAttributeHook = (node, data) => {
  if (data.attrName !== "style") return;
  if (unsafeStyle.test(data.attrValue)) {
    data.keepAttr = false;
    return;
  }
  // 브라우저 CSS 파서로 읽고 허용한 속성만 새 선언으로 옮긴다. 문자열·주석 경계를 직접 다루지 않는다.
  const parsed = node.ownerDocument.createElement("p").style;
  parsed.cssText = data.attrValue;
  const kept = node.ownerDocument.createElement("p").style;
  for (const name of allowedStyleProperties) {
    const value = parsed.getPropertyValue(name);
    if (value) kept.setProperty(name, value);
  }
  if (kept.length === 0) data.keepAttr = false;
  else data.attrValue = kept.cssText;
};

function sanitize(value: unknown, purifyOptions: PurifyOptions | undefined): string {
  // DOM이 없으면(서버 렌더) DOMPurify는 원문을 그대로 돌려주므로 아무것도 그리지 않는다.
  // SSR을 켜면 React가 dangerouslySetInnerHTML 불일치를 고치지 않으므로 마운트 뒤에 그려야 한다.
  if (!DOMPurify.isSupported) return "";
  // 훅은 이 호출 동안만 단다. 다른 코드의 DOMPurify 사용·removeAllHooks와 섞이지 않는다.
  DOMPurify.addHook("uponSanitizeAttribute", filterStyle);
  try {
    // 다른 코드가 DOMPurify.setConfig()를 부르면 이 호출 설정(FORBID_TAGS 포함)이 무시된다.
    return DOMPurify.sanitize(value as string, {
      ...purifyOptions,
      FORBID_TAGS: [...forbiddenTags, ...(purifyOptions?.FORBID_TAGS ?? [])],
    }) as string;
  } finally {
    DOMPurify.removeHook("uponSanitizeAttribute", filterStyle);
  }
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
