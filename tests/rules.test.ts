import { describe, expect, it } from "vitest";
import { hitOrWoundProbability } from "../src/engine/rules";

describe("hitOrWoundProbability", () => {
  it.each([
    { target: 2, expected: 5 / 6 },
    { target: 3, expected: 4 / 6 },
    { target: 4, expected: 3 / 6 },
    { target: 5, expected: 2 / 6 },
    { target: 6, expected: 1 / 6 },
  ])("returns the right probability for $target+", ({ target, expected }) => {
    expect(hitOrWoundProbability(target)).toBeCloseTo(expected);
  });

  it("always fails on a roll of 1", () => {
    expect(hitOrWoundProbability(1)).toBeCloseTo(5 / 6);
  });

  it("always succeeds on a roll of 6", () => {
    expect(hitOrWoundProbability(7)).toBeCloseTo(1 / 6);
  });
});