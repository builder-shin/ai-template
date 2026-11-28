/** inflection `capitalize`와 같다: 첫 글자만 대문자, 나머지는 소문자(`pt-BR` → `Pt-br`). */
export const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
