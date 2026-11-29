const COLOR = "#[0-9a-fA-F]{3,8}\\b";
const PX = "\\b\\d+(\\.\\d+)?px\\b";

const colorMsg = "색을 직접 쓰지 않는다. Astryx 토큰·컴포넌트 속성으로 지정한다.";
const pxMsg = "px 값을 직접 쓰지 않는다. Astryx 간격·크기 토큰으로 지정한다.";

const htmlMsg =
  "HTML 문자열을 DOM에 넣지 않는다. 저장된 HTML은 DOMPurify를 거치는 <RichTextField>로 보인다.";

// 원시 HTML 주입. JSX 속성·객체 스프레드·createElement props·직접 대입·DOM API를 모두 본다.
const htmlSyntax = [
  "JSXAttribute[name.name='dangerouslySetInnerHTML']",
  "Property[key.name='dangerouslySetInnerHTML']",
  "Property[key.value='dangerouslySetInnerHTML']",
  "MemberExpression[property.name=/^(dangerouslySetInnerHTML|innerHTML|outerHTML)$/]",
  "MemberExpression[property.value=/^(dangerouslySetInnerHTML|innerHTML|outerHTML)$/]",
  "CallExpression[callee.property.name=/^(insertAdjacentHTML|createContextualFragment|write|writeln)$/]",
].map((selector) => ({ selector, message: htmlMsg }));

const colorSyntax = [
  { selector: `Literal[value=/${COLOR}/]`, message: colorMsg },
  { selector: `TemplateElement[value.raw=/${COLOR}/]`, message: colorMsg },
];

const designSyntax = [
  {
    selector: "JSXOpeningElement[name.name=/^(div|span)$/]",
    message: "원시 <div>/<span> 대신 Astryx 레이아웃·텍스트 컴포넌트를 쓴다.",
  },
  // createElement("div")·document.createElement("span")로 JSX 규칙을 비켜 가지 못하게 한다.
  // shortcut: 문자열 변수 태그(const T = "div"; <T />)는 잡지 않는다. 우회가 보이면 타입 규칙으로 넓힌다.
  ...["callee.name", "callee.property.name"].map((callee) => ({
    selector: `CallExpression[${callee}='createElement'][arguments.0.value=/^(div|span)$/]`,
    message: "원시 <div>/<span> 대신 Astryx 레이아웃·텍스트 컴포넌트를 쓴다.",
  })),
  {
    selector: "JSXAttribute[name.name='style']",
    message: "style 속성 대신 Astryx 컴포넌트 속성과 토큰을 쓴다.",
  },
  ...colorSyntax,
  { selector: `Literal[value=/${PX}/]`, message: pxMsg },
  { selector: `TemplateElement[value.raw=/${PX}/]`, message: pxMsg },
];

/** hex 색을 허용하는 유일한 파일(G18). 본문에 저장하는 react-admin 글자색·형광펜 팔레트 값이다. */
export const paletteFile = "src/admin/input/rich-text/palette.ts";

/** HTML 주입을 허용하는 유일한 파일(D7). DOMPurify로 거른 값만 넣는다. */
export const richTextFile = "src/admin/field/RichTextField.tsx";

/** 숨긴 탭 패널(G17). display를 정하지 않는 section이어야 hidden이 듣는다. */
export const tabPanelFile = "src/admin/core/TabPanel.tsx";

// 원시 <section>은 위 두 파일(RichTextField의 section.ra-rich-text, TabPanel)에만 허용한다.
const sectionMsg =
  "원시 <section>은 RichTextField(D7)와 TabPanel(G17)에만 쓴다. 숨긴 탭 패널은 TabPanel을 쓴다.";
const sectionSyntax = [
  "JSXOpeningElement[name.name='section']",
  "CallExpression[callee.name='createElement'][arguments.0.value='section']",
  "CallExpression[callee.property.name='createElement'][arguments.0.value='section']",
].map((selector) => ({ selector, message: sectionMsg }));

/** 화면 코드의 디자인 안티목표를 막는다(§9.4, D11). @returns {import("eslint").Linter.Config[]} */
export function designConfig() {
  // E2E 고정 화면(Task 6)도 화면 규칙을 지킨다.
  const files = [
    "src/admin/**/*.{ts,tsx}",
    "src/resources/**/*.{ts,tsx}",
    "src/app/e2e-fixtures/**/*.{ts,tsx}",
  ];
  const ignores = ["**/*.test.{ts,tsx}"];
  return [
    {
      files,
      ignores,
      rules: {
        "no-restricted-syntax": ["error", ...designSyntax, ...sectionSyntax, ...htmlSyntax],
        "no-restricted-imports": [
          "error",
          {
            patterns: [{ group: ["*.css"], message: "CSS는 src/app/globals.css에서만 가져온다." }],
          },
        ],
      },
    },
    // 같은 규칙에서 HTML 주입·section 항목만 뺀다.
    {
      files: [richTextFile],
      ignores,
      rules: { "no-restricted-syntax": ["error", ...designSyntax] },
    },
    // 같은 규칙에서 hex 색 항목만 뺀다.
    {
      files: [paletteFile],
      ignores,
      rules: {
        "no-restricted-syntax": [
          "error",
          ...designSyntax.filter((entry) => !colorSyntax.includes(entry)),
          ...sectionSyntax,
          ...htmlSyntax,
        ],
      },
    },
    // 같은 규칙에서 section 항목만 뺀다.
    {
      files: [tabPanelFile],
      ignores,
      rules: { "no-restricted-syntax": ["error", ...designSyntax, ...htmlSyntax] },
    },
  ];
}
