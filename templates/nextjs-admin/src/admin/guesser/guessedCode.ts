import { capitalize } from "../core/capitalize";

/**
 * inflection 3 `singularize`의 규칙 중 흔한 것만 같은 순서로 옮겼다(purchases → purchase, statuses → status).
 * shortcut: 불규칙·불가산(people, news)과 -ves·-oes(shelves, heroes)·그리스어 -ses(analyses) 규칙은 없다. 이름이 어긋나면 출력 코드에서 고쳐 쓴다.
 */
const singularRules: [RegExp, string][] = [
  [/(alias|status|bus|campus|canvas)es$/i, "$1"],
  [/(octop|vir)uses$/i, "$1us"],
  [/^(summons|bonus)es$/i, "$1"],
  [/(m)ovies$/i, "$1ovie"],
  [/(x|ch|ss|sh)es$/i, "$1"],
  [/([^aeiouy]|qu)ies$/i, "$1y"],
  [/([^s])s$/i, "$1"],
];

export const singularize = (word: string) => {
  const rule = singularRules.find(([pattern]) => pattern.test(word));
  return rule ? word.replace(rule[0], rule[1]) : word;
};

/**
 * react-admin 추측기가 콘솔에 남기는 코드. import는 `@/admin`이다.
 * import 이름은 표현에 나온 태그를 모아 정렬하고 `DataTable.Col`처럼 점이 있는 이름은 뺀다.
 */
export const guessedCode = (view: "List" | "Show" | "Edit", resource: string, code: string) => {
  const components = [view as string]
    .concat([...new Set(Array.from(code.matchAll(/<([^/\s>]+)/g), (match) => match[1] ?? ""))])
    .filter((component) => component !== "span" && !/[A-Za-z]+\.[A-Za-z]+/i.test(component))
    .sort();
  return `Guessed ${view}:

import { ${components.join(", ")} } from "@/admin";

export const ${capitalize(singularize(resource))}${view} = () => (
    <${view}>
${code}
    </${view}>
);`;
};
