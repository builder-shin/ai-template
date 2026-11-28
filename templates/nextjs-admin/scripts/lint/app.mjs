import { architectureConfig } from "./boundaries.mjs";

/** admin의 계층 규칙이다. 정책은 화면 계층이 생기면 채운다. */
export function appArchitectureConfig(root) {
  return architectureConfig(root);
}
