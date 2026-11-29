import { describe, expect, it } from "vitest";
import { assembleSteps } from "./steps";

describe("assembleSteps", () => {
  it("전체 검사에만 astryx doctor 단계가 있다", () => {
    const full = assembleSteps({}, false, []).map((step) => step.name);
    expect(assembleSteps({}, false, []).find((step) => step.name === "doctor")?.args).toEqual([
      "astryx",
      "doctor",
    ]);
    expect(full.indexOf("doctor")).toBe(full.indexOf("harness") - 1);
    expect(assembleSteps({}, true, []).some((step) => step.name === "doctor")).toBe(false);
  });
});
