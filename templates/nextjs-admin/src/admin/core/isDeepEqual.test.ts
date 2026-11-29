import { expect, it } from "vitest";
import { isDeepEqual } from "./isDeepEqual";

it("isDeepEqual은 순환 참조에서 멈추고 나머지 값으로 판단한다", () => {
  const cyclic = (value: number) => {
    const node: Record<string, unknown> = { value };
    node.self = node;
    return node;
  };
  expect(isDeepEqual(cyclic(1), cyclic(1))).toBe(true);
  expect(isDeepEqual(cyclic(1), cyclic(2))).toBe(false);
  expect(
    isDeepEqual({ at: new Date(0), list: [1, { a: 2 }] }, { at: new Date(0), list: [1, { a: 2 }] }),
  ).toBe(true);
});
