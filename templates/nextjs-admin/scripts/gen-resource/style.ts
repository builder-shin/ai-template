import type { GeneratorStyle } from "../generator/names";

/** admin 리소스 이름은 JSON:API type·/bff/api 경로·메시지 키라 문자열에서 늘 kebab이다. */
export const style: GeneratorStyle = {
  tag: "gen:resource",
  quoted: "kebab",
  // admin 앱의 /admin·/bff·/login 경로와 겹치는 이름이다. sessions는 계약 리소스라 허용한다(G13).
  reserved: ["admin", "bff", "login"],
  defaultFilename: "resource.tsx",
};
