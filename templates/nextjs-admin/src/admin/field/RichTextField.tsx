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
// - style 속성의 CSS 안 URL(url()·image-set())과 그것을 숨기는 이스케이프(\)·주석. 외부 이미지는
//   img로 허용하므로 이것은 CSS로 숨긴 요청·스크립트 URL을 막는 것이다.
const unsafeStyle = /url\(|image(?:-set)?\(|\\|\/\*/i;
// - 화면을 덮는 배치 선언. position·z-index·inset·top·right·bottom·left와, 위치 지정 없이도 쌓임
//   맥락을 만들어 덮개를 옮기는 transform·translate·scale·rotate·offset(공급사 접두 포함). 정렬·색은 둔다.
const overlayProperty =
  /^(?:-(?:webkit|moz|ms|o)-)?(?:position|z-index|inset(?:-.*)?|top|right|bottom|left|transform(?:-.*)?|translate|scale|rotate|offset(?:-.*)?)$/;

const filterStyle: UponSanitizeAttributeHook = (node, data) => {
  if (data.attrName !== "style") return;
  if (unsafeStyle.test(data.attrValue)) {
    data.keepAttr = false;
    return;
  }
  // 브라우저 CSS 파서로 선언을 나눠 문자열·주석 경계를 직접 다루지 않는다.
  const style = node.ownerDocument.createElement("p").style;
  style.cssText = data.attrValue;
  for (const name of [...style]) if (overlayProperty.test(name)) style.removeProperty(name);
  if (style.length === 0) data.keepAttr = false;
  else data.attrValue = style.cssText;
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
