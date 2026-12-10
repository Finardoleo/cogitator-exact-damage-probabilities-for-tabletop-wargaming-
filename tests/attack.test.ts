import { describe, expect, it } from "vitest";
import { unsavedWoundProbability, binomialDistribution, 
  expectedUnsavedWounds, expectedDamage, 
  unsavedWoundDistribution, damageDistribution, 
  attacksNeededToKill, killProbability, unsavedWoundPerHitProbability,
  unsavedLethalWoundProbability,convolve, unsavedWoundsPerAttackDistribution } from "../src/engine/attack";

const weapon = { attacks: 10, skill: 3, strength: 4, ap: 1, damage: 1};
const target = { toughness: 4, save: 3, models: 5, wounds: 2, woundsRemaining: 2 };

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

  it("uses the invulnerable save when it is better", () => {
  const result = unsavedWoundProbability({ ...weapon, ap: 3 }, { ...target, invulnerable: 4 });
  expect(result).toBeCloseTo(1 / 6);
  });

  it("keeps the armour save when it is better", () => {
    const result = unsavedWoundProbability({ ...weapon, ap: 0 }, { ...target, invulnerable: 5 });
    expect(result).toBeCloseTo(1 / 9);
  });
});

describe("binomialDistribution", () => {
  it("returns certainty of 0 successes with no trials", () => {
    expect(binomialDistribution(0, 0.5)).toEqual([1]);
  });

  it("matches a fair coin tossed twice", () => {
    expect(binomialDistribution(2, 0.5)).toEqual([0.25, 0.5, 0.25]);
  });

  it("puts everything on 0 when success is impossible", () => {
    expect(binomialDistribution(3, 0)).toEqual([1, 0, 0, 0]);
  });

  it("puts everything on the last index when success is certain", () => {
    expect(binomialDistribution(3, 1)).toEqual([0, 0, 0, 1]);
  });

  it("sums to 1 and has mean trials * p", () => {
    const dist = binomialDistribution(10, 1 / 6);
    const total = dist.reduce((sum, p) => sum + p, 0);
    const mean = dist.reduce((sum, p, k) => sum + p * k, 0);
    expect(dist).toHaveLength(11);
    expect(total).toBeCloseTo(1);
    expect(mean).toBeCloseTo(10 / 6);
  });
});

describe("expectedUnsavedWounds", () => {
  it("multiplies the probability by the number of attacks", () => {
    expect(expectedUnsavedWounds(weapon, target)).toBeCloseTo(10 / 6);
  });

  it("returns 0 when there are no attacks", () => {
    expect(expectedUnsavedWounds({ ...weapon, attacks: 0 }, target)).toBe(0);
  });
    it("includes Sustained Hits", () => {
    expect(expectedDamage({ ...weapon, damage: 3, sustained: 1 }, target)).toBeCloseTo(25 / 4);
  });

  it.each([
    { strength: 4, expected: 25 / 12 },
    { strength: 8, expected: 35 / 12 },
  ])("adds Lethal Hits at S$strength", ({ strength, expected }) => {
    expect(expectedUnsavedWounds({ ...weapon, strength, lethal: true }, target)).toBeCloseTo(expected);
  });

  it("ignores Lethal Hits when it is false", () => {
    expect(expectedUnsavedWounds({ ...weapon, lethal: false }, target)).toBeCloseTo(10 / 6);
  });

  it("works with Lethal Hits when only a 6 hits", () => {
    expect(expectedUnsavedWounds({ ...weapon, skill: 6, lethal: true }, target)).toBeCloseTo(5 / 6);
  });

  it("combines Lethal Hits and Sustained Hits", () => {
    expect(expectedUnsavedWounds({ ...weapon, lethal: true, sustained: 1 }, target)).toBeCloseTo(5 / 2);
  });
});

describe("unsavedSustainedWoundProbability", () => {
  
  it.each([
    { strength: 4, ap: 1, save: 3, invulnerable: undefined, expected: 1 / 4 },
    { strength: 8, ap: 1, save: 3, invulnerable: undefined, expected: 5 / 12 },
    { strength: 4, ap: 0, save: 3, invulnerable: undefined, expected: 1 / 6 },
    { strength: 4, ap: 2, save: 5, invulnerable: undefined, expected: 1 / 2 },
    { strength: 4, ap: 3, save: 3, invulnerable: 4, expected: 1 / 4 },
    { strength: 4, ap: 0, save: 3, invulnerable: 5, expected: 1 / 6 },
  ])(
    "S$strength, AP $ap, save $save+, invulnerable $invulnerable",
    ({ strength, ap, save, invulnerable, expected }) => {
      const result = unsavedWoundPerHitProbability(
        { ...weapon, strength, ap, sustained: 1 },
        { ...target, save, invulnerable },
      );
      expect(result).toBeCloseTo(expected);
    },
  );

  it("does not depend on the value of X or on the hit roll", () => {
    const base = unsavedWoundPerHitProbability({ ...weapon, sustained: 1 }, target);
    expect(unsavedWoundPerHitProbability({ ...weapon, sustained: 3 }, target)).toBeCloseTo(base);
    expect(unsavedWoundPerHitProbability({ ...weapon, skill: 6, sustained: 1 }, target)).toBeCloseTo(base);
  });
});

describe("unsavedLethalWoundProbability", () => {
  it.each([
    { strength: 4, ap: 1, save: 3, invulnerable: undefined, expected: 1 / 2 },
    { strength: 4, ap: 0, save: 3, invulnerable: undefined, expected: 1 / 3 },
    { strength: 4, ap: 2, save: 5, invulnerable: undefined, expected: 1 },
    { strength: 4, ap: 3, save: 3, invulnerable: 4, expected: 1 / 2 },
    { strength: 4, ap: 0, save: 3, invulnerable: 5, expected: 1 / 3 },
    { strength: 1, ap: 1, save: 3, invulnerable: undefined, expected: 1 / 2 },
  ])(
    "S$strength, AP $ap, save $save+, invulnerable $invulnerable",
    ({ strength, ap, save, invulnerable, expected }) => {
      const result = unsavedLethalWoundProbability(
        { ...weapon, strength, ap },
        { ...target, save, invulnerable },
      );
      expect(result).toBeCloseTo(expected);
    },
  );
});

describe("expectedDamage", () => {
  it.each([
    { damage: 1, fnp: undefined, expected: 10 / 6 },
    { damage: 3, fnp: undefined, expected: 5 },
    { damage: 3, fnp: 5, expected: 10 / 3 },
    { damage: 3, fnp: 6, expected: 25 / 6 },
  ])("damage $damage, FNP $fnp", ({ damage, fnp, expected }) => {
    const result = expectedDamage({ ...weapon, damage }, { ...target, fnp });
    expect(result).toBeCloseTo(expected);
  });
    it("includes Sustained Hits", () => {
    expect(expectedDamage({ ...weapon, damage: 3, sustained: 1 }, target)).toBeCloseTo(25 / 4);
  });
});

describe("unsavedWoundDistribution", () => {
  it("matches a hand-calculated case with 2 attacks", () => {
    const dist = unsavedWoundDistribution({ ...weapon, attacks: 2 }, target);
    expect(dist).toHaveLength(3);
    expect(dist[0]).toBeCloseTo(25 / 36);
    expect(dist[1]).toBeCloseTo(10 / 36);
    expect(dist[2]).toBeCloseTo(1 / 36);
  });

  describe("damageDistribution", () => {
  it("rolls Feel No Pain for each point of damage", () => {
    const dist = damageDistribution(2, 5);
    expect(dist[0]).toBeCloseTo(1 / 9);
    expect(dist[1]).toBeCloseTo(4 / 9);
    expect(dist[2]).toBeCloseTo(4 / 9);
  });

  it("handles a single point of damage", () => {
    const dist = damageDistribution(1, 6);
    expect(dist[0]).toBeCloseTo(1 / 6);
    expect(dist[1]).toBeCloseTo(5 / 6);
  });
});

  it("sums to 1 and agrees with the expected value", () => {
    const dist = unsavedWoundDistribution(weapon, target);
    const total = dist.reduce((sum, p) => sum + p, 0);
    const mean = dist.reduce((sum, p, k) => sum + p * k, 0);
    expect(total).toBeCloseTo(1);
    expect(mean).toBeCloseTo(10 / 6);
  });
});

describe("attacksNeededToKill", () => {
  it.each([
    { models: 5, wounds: 2, woundsRemaining: 2, damage: 1, expected: 10 },
    { models: 5, wounds: 2, woundsRemaining: 2, damage: 6, expected: 5 },
    { models: 2, wounds: 3, woundsRemaining: 3, damage: 2, expected: 4 },
    { models: 2, wounds: 3, woundsRemaining: 2, damage: 2, expected: 3 },
    { models: 3, wounds: 4, woundsRemaining: 1, damage: 3, expected: 5 },
    { models: 1, wounds: 10, woundsRemaining: 7, damage: 3, expected: 3 },
  ])(
    "$models models, $woundsRemaining/$wounds wounds, damage $damage",
    ({ damage, expected, ...unit }) => {
      const result = attacksNeededToKill({ ...weapon, damage }, { ...target, ...unit });
      expect(result).toBe(expected);
    },
  );
});

describe("killProbability", () => {
  const single = { ...target, models: 1, wounds: 1, woundsRemaining: 1 };
  const twoAttacks = { ...weapon, attacks: 2 };

  it.each([
    { models: 1, expected: 11 / 36 },
    { models: 2, expected: 1 / 36 },
    { models: 3, expected: 0 },
  ])("2 attacks against $models one-wound models", ({ models, expected }) => {
    expect(killProbability(twoAttacks, { ...single, models })).toBeCloseTo(expected);
  });

  it("accounts for wasted damage", () => {
    const unit = { ...target, models: 2, wounds: 3, woundsRemaining: 3 };
    expect(killProbability({ ...weapon, damage: 2 }, unit)).toBeCloseTo(0.0697, 4);
  });

  it.each([
    { attacks: 1, damage: 2, models: 1, wounds: 2, expected: 2 / 27 },
    { attacks: 2, damage: 1, models: 1, wounds: 1, expected: 17 / 81 },
    { attacks: 2, damage: 2, models: 2, wounds: 1, expected: 16 / 729 },
  ])(
    "with FNP: $attacks attacks, damage $damage, $models x $wounds wounds",
    ({ attacks, damage, models, wounds, expected }) => {
      const unit = { ...target, models, wounds, woundsRemaining: wounds, fnp: 5 };
      expect(killProbability({ ...weapon, attacks, damage }, unit)).toBeCloseTo(expected);
    },
  );
});

describe("hit rolls worsened by benefit of cover", () => {
  const oneModel = { ...target, models: 1, wounds: 1, woundsRemaining: 1 };

  it("a 4+ shooter hits half the time", () => {
    expect(expectedUnsavedWounds({ ...weapon, skill: 4 }, target)).toBeCloseTo(5 / 4);
  });

  it("keeps Sustained Hits on an unmodified 6", () => {
    expect(expectedUnsavedWounds({ ...weapon, skill: 4, sustained: 1 }, target)).toBeCloseTo(5 / 3);
  });

  it("keeps Lethal Hits on an unmodified 6", () => {
    const result = expectedUnsavedWounds({ ...weapon, skill: 4, strength: 8, lethal: true }, target);
    expect(result).toBeCloseTo(20 / 9);
  });

  it.each([
    { label: "no special rules", rules: {} },
    { label: "Sustained Hits 1", rules: { sustained: 1 } },
    { label: "Lethal Hits", rules: { lethal: true } },
  ])("a 7+ hit roll behaves like 6+ ($label)", ({ rules }) => {
    const worse = expectedUnsavedWounds({ ...weapon, skill: 7, ...rules }, target);
    const limit = expectedUnsavedWounds({ ...weapon, skill: 6, ...rules }, target);
    expect(worse).toBeCloseTo(limit);
  });

  it("a 7+ hit roll gives the same distribution as 6+", () => {
    const rules = { sustained: 1, lethal: true };
    const worse = unsavedWoundDistribution({ ...weapon, skill: 7, ...rules }, target);
    const limit = unsavedWoundDistribution({ ...weapon, skill: 6, ...rules }, target);
    expect(worse).toHaveLength(limit.length);
    limit.forEach((p, k) => expect(worse[k]).toBeCloseTo(p));
  });

  it("lowers the chance of destroying the unit", () => {
    const result = killProbability({ ...weapon, attacks: 2, skill: 4 }, oneModel);
    expect(result).toBeCloseTo(15 / 64);
  });
});

describe("convolve", () => {
  it("adds two coin tosses", () => {
    expect(convolve([0.5, 0.5], [0.5, 0.5])).toEqual([0.25, 0.5, 0.25]);
  });

  it("keeps a distribution when combined with a certain zero", () => {
    expect(convolve([1], [0.2, 0.8])).toEqual([0.2, 0.8]);
  });

  it("handles lists of different sizes", () => {
    const result = convolve([0.5, 0.5], [0.7, 0.2, 0.1]);
    [0.35, 0.45, 0.15, 0.05].forEach((p, k) => expect(result[k]).toBeCloseTo(p));
  });
});

describe("unsavedWoundsPerAttackDistribution", () => {
  it.each([
    { label: "no special rules", rules: {}, expected: [5 / 6, 1 / 6] },
    { label: "Sustained Hits 1", rules: { sustained: 1 }, expected: [77 / 96, 18 / 96, 1 / 96] },
    { label: "Lethal Hits", rules: { lethal: true }, expected: [19 / 24, 5 / 24] },
    {
      label: "Lethal Hits and Sustained Hits 1",
      rules: { lethal: true, sustained: 1 },
      expected: [37 / 48, 10 / 48, 1 / 48],
    },
  ])("$label", ({ rules, expected }) => {
    const dist = unsavedWoundsPerAttackDistribution({ ...weapon, ...rules }, target);
    expect(dist).toHaveLength(expected.length);
    expected.forEach((p, k) => expect(dist[k]).toBeCloseTo(p));
  });
});

describe("unsavedWoundDistribution agrees with expectedUnsavedWounds", () => {
  it.each([
    { label: "no special rules", rules: {} },
    { label: "Sustained Hits 2", rules: { sustained: 2 } },
    { label: "Lethal Hits", rules: { lethal: true } },
    { label: "Lethal Hits and Sustained Hits 1", rules: { lethal: true, sustained: 1 } },
  ])("$label", ({ rules }) => {
    const w = { ...weapon, ...rules };
    const dist = unsavedWoundDistribution(w, target);
    const total = dist.reduce((sum, p) => sum + p, 0);
    const mean = dist.reduce((sum, p, k) => sum + p * k, 0);
    expect(total).toBeCloseTo(1);
    expect(mean).toBeCloseTo(expectedUnsavedWounds(w, target));
  });
});

describe("killProbability without FNP, with Sustained Hits and Lethal Hits", () => {
  const twoAttacks = { ...weapon, attacks: 2, damage: 1 };
  const oneModel = { ...target, models: 1, wounds: 1, woundsRemaining: 1 };

  it.each([
    { label: "Sustained Hits 1", rules: { sustained: 1 }, models: 1, expected: 3287 / 9216 },
    { label: "Sustained Hits 1, two models", rules: { sustained: 1 }, models: 2, expected: 515 / 9216 },
    { label: "Lethal Hits", rules: { lethal: true }, models: 1, expected: 215 / 576 },
  ])("$label", ({ rules, models, expected }) => {
    const result = killProbability({ ...twoAttacks, ...rules }, { ...oneModel, models });
    expect(result).toBeCloseTo(expected);
  });
});

describe("killProbability with FNP, Sustained Hits and Lethal Hits", () => {
  const twoAttacks = { ...weapon, attacks: 2, damage: 1 };
  const oneModel = { ...target, models: 1, wounds: 1, woundsRemaining: 1, fnp: 5 };

  it("with Sustained Hits", () => {
    const result = killProbability({ ...twoAttacks, sustained: 1 }, oneModel);
    expect(result).toBeCloseTo(11687 / 46656);
  });

  it("with Lethal Hits", () => {
    const result = killProbability({ ...twoAttacks, lethal: true }, oneModel);
    expect(result).toBeCloseTo(335 / 1296);
  });
});