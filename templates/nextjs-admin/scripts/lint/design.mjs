const COLOR = "#[0-9a-fA-F]{3,8}\\b";
const PX = "\\b\\d+(\\.\\d+)?px\\b";

const colorMsg = "색을 직접 쓰지 않는다. Astryx 토큰·컴포넌트 속성으로 지정한다.";
const pxMsg = "px 값을 직접 쓰지 않는다. Astryx 간격·크기 토큰으로 지정한다.";

/** 화면 코드의 디자인 안티목표를 막는다(§9.4, D11). @returns {import("eslint").Linter.Config} */
export function designConfig() {
  return {
    files: ["src/admin/**/*.{ts,tsx}", "src/resources/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXOpeningElement[name.name=/^(div|span)$/]",
          message: "원시 <div>/<span> 대신 Astryx 레이아웃·텍스트 컴포넌트를 쓴다.",
        },
        {
          selector: "JSXAttribute[name.name='style']",
          message: "style 속성 대신 Astryx 컴포넌트 속성과 토큰을 쓴다.",
        },
        {
          // D7의 유일한 예외: className에 "ra-rich-text"를 둔 <section>(RichTextField)만 HTML을 넣는다.
          selector:
            "JSXOpeningElement:not([name.name='section']:has(JSXAttribute[name.name='className'] Literal[value='ra-rich-text'])) > JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: "HTML은 DOMPurify를 거쳐 section.ra-rich-text(RichTextField)로만 그린다.",
        },
        { selector: `Literal[value=/${COLOR}/]`, message: colorMsg },
        { selector: `Literal[value=/${PX}/]`, message: pxMsg },
        { selector: `TemplateElement[value.raw=/${COLOR}/]`, message: colorMsg },
        { selector: `TemplateElement[value.raw=/${PX}/]`, message: pxMsg },
      ],
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["*.css"], message: "CSS는 src/app/globals.css에서만 가져온다." }] },
      ],
    },
  };
}
