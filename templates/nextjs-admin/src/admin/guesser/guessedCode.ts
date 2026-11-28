import { capitalize } from "../core/capitalize";

/**
 * inflection `singularize`의 흔한 영어 규칙만 옮겼다(posts → post, categories → category, boxes → box).
 * shortcut: 불규칙 복수(people, children 등)는 그대로 둔다. 이름이 어긋나면 출력 코드에서 고쳐 쓴다.
 */
export const singularize = (word: string) => {
  if (/ies$/i.test(word)) return word.slice(0, -3) + "y";
  if (/(s|x|z|ch|sh)es$/i.test(word)) return word.slice(0, -2);
  if (/[^s]s$/i.test(word)) return word.slice(0, -1);
  return word;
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
