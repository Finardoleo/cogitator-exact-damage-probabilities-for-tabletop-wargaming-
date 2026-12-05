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