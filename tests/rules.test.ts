import { describe, expect, it } from "vitest";
import { hitOrWoundProbability, saveProbability, woundTarget } from "../src/engine/rules";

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

describe("saveProbability", () => {
  it.each([
    { save: 3, ap: 0, expected: 4 / 6 },
    { save: 3, ap: 1, expected: 3 / 6 },
    { save: 2, ap: 0, expected: 5 / 6 },
    { save: 6, ap: 0, expected: 1 / 6 },
    { save: 5, ap: 2, expected: 0 },
    { save: 6, ap: 4, expected: 0 },
  ])("save $save+ with AP $ap", ({ save, ap, expected }) => {
    expect(saveProbability(save, ap)).toBeCloseTo(expected);
  });
});

describe("woundTarget", () => {
  it.each([
    { s: 8, t: 4, expected: 2 },
    { s: 9, t: 4, expected: 2 },
    { s: 5, t: 4, expected: 3 },
    { s: 7, t: 4, expected: 3 },
    { s: 4, t: 4, expected: 4 },
    { s: 3, t: 4, expected: 5 },
    { s: 3, t: 5, expected: 5 },
    { s: 2, t: 4, expected: 6 },
    { s: 1, t: 4, expected: 6 },
  ])("S$s against T$t needs $expected+", ({ s, t, expected }) => {
    expect(woundTarget(s, t)).toBe(expected);
  });
});

