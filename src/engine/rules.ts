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