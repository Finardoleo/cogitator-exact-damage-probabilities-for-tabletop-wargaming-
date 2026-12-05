import { describe, expect, it } from "vitest";
import { unsavedWoundProbability } from "../src/engine/attack";

const weapon = { attacks: 10, skill: 3, strength: 4, ap: 1 };
const target = { toughness: 4, save: 3 };

describe("unsavedWoundProbability", () => {
  it("combines hit, wound and failed save", () => {
    expect(unsavedWoundProbability(weapon, target)).toBeCloseTo(1 / 6);
  });

  it("handles a weapon with no AP", () => {
    expect(unsavedWoundProbability({ ...weapon, ap: 0 }, target)).toBeCloseTo(1 / 9);
  });

  it("uses Strength against Toughness", () => {
    expect(unsavedWoundProbability({ ...weapon, strength: 8 }, target)).toBeCloseTo(5 / 18);
  });

  it("ignores the save when it is impossible", () => {
    const result = unsavedWoundProbability({ ...weapon, ap: 2 }, { ...target, save: 5 });
    expect(result).toBeCloseTo(1 / 3);
  });
});