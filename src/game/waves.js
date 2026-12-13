// Wave planning. Pure functions with no DOM, so they run in tests and in the browser alike.

import { mulberry32 } from '../engine/math.js';

/** How many "cost points" of enemies a wave gets. */
export function waveBudget(wave) {
  return 5 + wave * 4;
}

/** Seconds between two spawns in a wave. */
export function spawnInterval(wave) {
  return Math.max(0.22, 0.95 - wave * 0.06);
}

/**
 * Decide which enemies a wave sends, in order. Same (wave, seed, enemies) -> same plan,
 * which keeps runs comparable between the AI build-off versions.
 * @returns {string[]} enemy ids
 */
export function planWave(wave, enemies, seed) {
  const rng = mulberry32((seed >>> 0) * 7919 + wave);
  // Bosses never come in the normal mix; they end every 5th wave instead (see boss.js).
  const pool = enemies.filter((e) => e.minWave <= wave && !e.boss);
  const plan = [];
  let budget = waveBudget(wave);
  while (budget > 0) {
    const affordable = pool.filter((e) => e.cost <= budget);
    if (affordable.length === 0) break;
    const choice = affordable[Math.floor(rng() * affordable.length)];
    plan.push(choice.id);
    budget -= choice.cost;
  }
  return plan;
}

/**
 * Up to `count` different patches to offer after a wave, skipping any the player has maxed.
 * @param {Record<string, number>} owned patch id -> times picked
 */
export function offerPatches(patches, owned, rng, count = 3) {
  const open = patches.filter((p) => p.maxStacks === undefined || (owned[p.id] ?? 0) < p.maxStacks);
  const offer = [];
  while (offer.length < count && open.length > 0) {
    offer.push(open.splice(Math.floor(rng() * open.length), 1)[0]);
  }
  return offer;
}
