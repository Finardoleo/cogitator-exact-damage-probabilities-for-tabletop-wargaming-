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
 * Probability that a hit that rolls to wound results in an unsaved wound.
 * 
 * @param weapon - Profile of the attacking weapon.
 * @param target - Profile of the target.
 * @returns A probability between 0 and 1 of the attack going through.
 */
export function unsavedWoundPerHitProbability(weapon: Weapon, target: Target): number {
    const wound = hitOrWoundProbability(woundTarget(weapon.strength, target.toughness));
    let failedSave = 1 - saveProbability(target.save, weapon.ap);
    if(target.invulnerable !== undefined) failedSave = Math.min(failedSave, 1 - saveProbability(target.invulnerable, 0));
    return wound * failedSave;
}

/**
 * Probability that a critical hit with Lethal Hits results in an unsaved wound.
 * 
 * @param weapon - Profile of the attacking weapon.
 * @param target - Profile of the target.
 * @returns A probability between 0 and 1 of the attack going through.
 */
export function unsavedLethalWoundProbability(weapon: Weapon, target: Target): number {
    let failedSave = 1 - saveProbability(target.save, weapon.ap);
    if(target.invulnerable !== undefined) failedSave = Math.min(failedSave, 1 - saveProbability(target.invulnerable, 0));
    return failedSave;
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
 * Distribution of the sum of two independent random quantities.
 *
 * @param a - Distribution of the first quantity (index k holds the probability of k).
 * @param b - Distribution of the second quantity (index k holds the probability of k).
 * @returns An array where index n holds the probability that the two quantities add up to n.
 */
export function convolve(a: number[], b: number[]): number[] {
    const result = new Array(a.length + b.length - 1).fill(0);
    for (let i = 0; i < a.length; i++) {
        for (let j = 0; j < b.length; j++) {
            result[i + j] += a[i] * b[j];
        }
    }
    return result;
}

/**
 * Expected number of unsaved wounds from a complete attack sequence 
 * 
 * @param weapon - Profile of the attacking weapon.
 * @param target - Profile of the target.
 * @returns The average number of unsaved wounds (may not be an integer).
 */
export function expectedUnsavedWounds(weapon: Weapon, target: Target): number {
    const regularWounds = weapon.attacks * unsavedWoundProbability(weapon, target);
    let sustainedWounds = 0; 
    let lethalWounds = 0;
    if (weapon.sustained !== undefined) sustainedWounds = weapon.attacks * 1/6 * weapon.sustained * 
                                    unsavedWoundPerHitProbability(weapon, target); 
    if (weapon.lethal) {
        const wound = hitOrWoundProbability(woundTarget(weapon.strength, target.toughness));
        lethalWounds = weapon.attacks * 1/6 * unsavedLethalWoundProbability(weapon, target) * (1 - wound);
    }
    return regularWounds + sustainedWounds + lethalWounds;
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
 * Probability distribution of the number of unsaved wounds from a complete attack sequence,
 * including now the extra hits of Sustained Hits and the auto-wounds of Lethal Hits.
 *
 * @param weapon - Profile of the attacking weapon.
 * @param target - Profile of the target.
 * @returns An array where index k holds the probability of exactly k unsaved wounds.
 */
export function unsavedWoundDistribution(weapon: Weapon, target: Target): number[] {
    const perAttack = unsavedWoundsPerAttackDistribution(weapon, target);
    let dist = [1];
    for (let i = 0; i < weapon.attacks; i++) {
        dist = convolve(dist, perAttack);
    }
    return dist;
}

/**
 * Probability distribution of the unsaved wounds caused by a single attack,
 * including the extra hits of Sustained Hits and the auto-wound of Lethal Hits.
 *
 * @param weapon - Profile of the attacking weapon.
 * @param target - Profile of the target.
 * @returns An array where index k holds the probability of exactly k unsaved wounds.
 */
export function unsavedWoundsPerAttackDistribution(weapon: Weapon, target: Target): number[] {
    const hit = hitOrWoundProbability(weapon.skill);
    const crit = 1 / 6;
    const q = unsavedWoundPerHitProbability(weapon, target);
    const r = weapon.lethal ? unsavedLethalWoundProbability(weapon, target) : q;
    const extra = binomialDistribution(weapon.sustained ?? 0, q);

    const miss = [1];
    const normal = [1 - q, q];
    const critical = convolve([1 - r, r], extra);

    const result = new Array(critical.length).fill(0);
    result[0] += (1 - hit) * miss[0];
        for (let k = 0; k < normal.length; k++) {
        result[k] += (hit - crit) * normal[k];
    }
    for (let k = 0; k < critical.length; k++) {
        result[k] += crit * critical[k];
    }
    return result;
}

/**
 * Probability distribution of the damage that gets through FNP
 * per successful attack.
 *
 * @param damage - Damage characteristic of the weapon.
 * @param fnp - Feel No Pain value (5 means 5+).
 * @returns An array where index d holds the probability of dealing d damage.
 */
export function damageDistribution(damage: number, fnp: number): number[] {
    return binomialDistribution(damage, 1 - saveProbability(fnp, 0));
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
 * Determines the chances of wiping out the target unit,
 * accounting for Feel No Pain, Sustained Hits and Lethal Hits.
 *
 * @param weapon - Profile of the attacking weapon.
 * @param target - Profile of the target.
 * @returns A probability between 0 and 1 of destroying the target unit.
 */
export function killProbability(weapon: Weapon, target: Target): number {
    if (target.fnp === undefined) {
        let killingProbability = 0;
        const attacksNeeded = attacksNeededToKill(weapon, target);
        const woundDistribution = unsavedWoundDistribution(weapon, target).slice(attacksNeeded);
        for (let k = 0; k < woundDistribution.length; k++) {
            killingProbability += woundDistribution[k];
        }
        return killingProbability;
    }

    const unsavedWounds = unsavedWoundDistribution(weapon, target);
    const damage = damageDistribution(weapon.damage, target.fnp);
    const total = (target.models - 1) * target.wounds + target.woundsRemaining;

    let state = new Array(total + 1).fill(0);
    state[total] = 1;
    let killing = 0; // com 0 ferimentos, a unidade continua viva

    for (let k = 1; k < unsavedWounds.length; k++) {
        const next = new Array(total + 1).fill(0);
        next[0] = state[0];

        for (let t = 1; t <= total; t++) {
            const current = ((t - 1) % target.wounds) + 1;

            for (let d = 0; d < damage.length; d++) {
                const lost = Math.min(d, current);
                next[t - lost] += state[t] * damage[d];
            }
        }
        state = next;
        killing += unsavedWounds[k] * state[0];
    }

    return killing;
}
