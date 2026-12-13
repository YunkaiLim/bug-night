// Boss rules. Pure functions with no DOM and no world state, so they run in tests too.
// The simulation glue (spawning, shedding, celebrating) lives in world.js.

/** Every 5th wave ends with a boss. */
export const BOSS_EVERY = 5;

/** Below this share of its HP the boss gets angry: faster, and it sheds twice as many bugs. */
export const ENRAGE_AT = 0.5;

/** Never more than this many shed bugs alive at once, so phones stay readable. */
export const MAX_SHED_ALIVE = 12;

/** Seconds of the "incoming" warning before the boss shows up. */
export const WARNING_TIME = 2;

/** Seconds the name banner stays up (it overlaps the boss's entrance). */
export const BANNER_TIME = 3.6;

/** Seconds of celebration after the boss is fixed, before the patch screen. */
export const VICTORY_TIME = 3.2;

/** Seconds the game freezes on the killing blow (hit-stop). */
export const HIT_STOP = 0.45;

export const isBossWave = (wave) => Number.isInteger(wave) && wave > 0 && wave % BOSS_EVERY === 0;

/**
 * Which boss ends this wave, or null. Bosses take turns if there is more than one.
 * @param {object[]} enemies enemy defs; bosses have a `boss` field
 */
export function pickBoss(wave, enemies) {
  if (!isBossWave(wave)) return null;
  const bosses = enemies.filter((e) => e.boss && e.minWave <= wave);
  if (bosses.length === 0) return null;
  return bosses[(wave / BOSS_EVERY - 1) % bosses.length];
}

/**
 * How many shed points a hit crossed. The boss sheds once every `every` share of its max HP,
 * so harder hitters see more bugs, but the total per fight stays the same.
 */
export function shedsCrossed(hpBefore, hpAfter, maxHp, every) {
  if (!(maxHp > 0) || !(every > 0) || hpAfter <= 0) return 0;
  const chunk = maxHp * every;
  const chunksLost = (hp) => Math.floor((maxHp - Math.min(maxHp, hp)) / chunk + 1e-9);
  return Math.max(0, chunksLost(hpAfter) - chunksLost(hpBefore));
}

/** True when this hit pushed the boss over the enrage line. */
export const crossedEnrage = (hpBefore, hpAfter, maxHp) =>
  hpAfter > 0 && hpBefore > maxHp * ENRAGE_AT && hpAfter <= maxHp * ENRAGE_AT;

/** Bugs shed per shed point: one, or two once enraged. */
export const shedBatch = (enraged) => (enraged ? 2 : 1);

/**
 * Extra HP for later bosses, on top of the normal per-wave scaling: by then the player has
 * stacked many patches, and a boss should still take a while.
 */
export const bossHpScale = (wave) => 1 + 0.6 * Math.max(0, Math.floor(wave / BOSS_EVERY) - 1);

/** Points for fixing a boss: its score, times how many boss waves you have reached. */
export const bossReward = (score, wave) => score * Math.max(1, Math.floor(wave / BOSS_EVERY));
