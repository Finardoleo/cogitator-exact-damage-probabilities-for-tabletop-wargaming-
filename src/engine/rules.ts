/**
 * Probability of passing a hit/wound roll on D6.
 * A roll of 1 always fails and a 6 always succeeds.
 *
 * @param skill - The skill level needed to pass the roll (3 means 3+).
 * @returns A probability between 1/6 and 5/6.
 */

export function hitOrWoundProbability(skill: number): number {
  const needed = Math.min(Math.max(skill, 2), 6);
  return (7 - needed) / 6;
}

/**
 * Probability of passing a save roll on D6.
 *
 * @param save - The save roll needed to pass the roll (3 means 3+).
 * @param ap - The armor penetration value of the weapon, must be positive. 
 * @returns A probability between 1/6 and 5/6 or 0 if the save is impossible.
 */

export function saveProbability(save: number, ap: number): number {
  const saveNeeded = Math.max(save + ap, 2);
  return saveNeeded > 6 ? 0 : (7 - saveNeeded) / 6;
}