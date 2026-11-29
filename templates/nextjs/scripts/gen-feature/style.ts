import type { GeneratorStyle } from "../generator/names";

/** web 기능 생성기는 문자열 하나뿐인 이름을 camel namespace로 바꾼다. */
export const style: GeneratorStyle = {
  tag: "gen:feature",
  quoted: "camel",
  reserved: [],
  defaultFilename: "feature.tsx",
};
