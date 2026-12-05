import { hitOrWoundProbability, saveProbability, woundTarget } from "./rules";
import type { Weapon, Target } from "./types";

/**
 * Probability of a single attack cause an unsaved wound.
 * 
 * @param weapon - Profile of the attacking weapon.
 * @param target - Profile of the target.
 * @returns A probability between 0 and 1 of the attack going through.
 */
export function unsavedWoundProbability(weapon: Weapon, target: Target): number {
    const hit = hitOrWoundProbability(weapon.skill);
    const wound = hitOrWoundProbability(woundTarget(weapon.strength, target.toughness));
    let failedSave = 1 - saveProbability(target.save, weapon.ap);
    if(target.invulnerable !== undefined) failedSave = Math.min(failedSave, 1 - saveProbability(target.invulnerable, 0));
    return hit * wound * failedSave;
}

/**
 * Binomial distribution built one trial at a time.
 *
 * @param trials - Number of independent trials.
 * @param p - Probability of success in each trial.
 * @returns An array where index k holds the probability of exactly k successes.
 */
export function binomialDistribution(trials: number, p: number): number[] {

    let dist = [1];

    for (let i = 0; i < trials; i++) {
        const next = new Array(dist.length + 1).fill(0);
        for(let k = 0; k < dist.length; k++) {
            next[k] += dist[k] * (1 - p);
            next[k + 1] += dist[k] * p;
        }
        dist = next;
    }

    return dist; 
}

/**
 * Expected number of unsaved wounds from a complete attack sequence 
 * 
 * @param weapon - Profile of the attacking weapon.
 * @param target - Profile of the target.
 * @returns The average number of unsaved wounds (may not be an integer).
 */
export function expectedUnsavedWounds(weapon: Weapon, target: Target): number {
    return weapon.attacks * unsavedWoundProbability(weapon, target);
}

/**
 * Expected amount of damage dealt to target unit.
 * 
 * @param weapon - Profile of the attacking weapon.
 * @param target - Profile of the target.
 * @returns The average amount of damage dealt with or without Feel No Pain.
 */
export function expectedDamage(weapon: Weapon, target: Target): number {
    let damage = expectedUnsavedWounds(weapon, target) * weapon.damage;
    if(target.fnp !== undefined) damage *= 1 - saveProbability(target.fnp, 0);
    return damage;
}

/**
 * Probability distribution of the number of successful attacks.
 *
 * @param weapon - Profile of the attacking weapon.
 * @param target - Profile of the target.
 * @returns An array where index k holds the probability of exactly k attacks succeeding.
 */
export function unsavedWoundDistribution(weapon: Weapon, target: Target): number[] {
    const p = unsavedWoundProbability(weapon, target);
    return binomialDistribution(weapon.attacks, p);
}

/**
 * Determines the amount of attacks needed to kill a unit.
 * 
 * @param weapon - Profile of the attacking weapon.
 * @param target - Profile of the target.
 * @returns The number of attacks required to destroy the unit.
 */
export function attacksNeededToKill(weapon: Weapon, target: Target): number {
    return Math.ceil(target.woundsRemaining / weapon.damage) 
    + (target.models - 1) 
    * Math.ceil(target.wounds / weapon.damage)
}

/**
 * Determines the chances of wiping out the target unit.
 * It does not account for FNP.
 * 
 * @param weapon - Profile of the attacking weapon.
 * @param target - Profile of the target.
 * @returns A probability between 0 and 1 of destroying the target unit.
 */
export function killProbability(weapon: Weapon, target:Target): number {
    let killingProbability = 0;
    const attacksNeeded = attacksNeededToKill(weapon, target);
    const woundDistribution = unsavedWoundDistribution(weapon, target).slice(attacksNeeded);
    for (let k = 0; k < woundDistribution.length; k++) {
        killingProbability += woundDistribution[k];
    }
    return killingProbability;
}