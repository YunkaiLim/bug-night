// The content registry. Every enemy and patch in the game is listed here.
// Added a file? Import it below and put it in the list. `npm test` fails if you forget.

import { behaviors } from './behaviors.js';
import { validateEnemy, validatePatch } from './schema.js';

// --- Enemies (content/enemies/*.js) ---------------------------------------
import nullPointer from './enemies/null-pointer.js';
import offByOne from './enemies/off-by-one.js';
import heisenbug from './enemies/heisenbug.js';
import raceCondition from './enemies/race-condition.js';
import memoryLeak from './enemies/memory-leak.js';
import infiniteLoop from './enemies/infinite-loop.js';
import legacyCodebase from './enemies/legacy-codebase.js'; // boss, every 5th wave

// --- Patches: the upgrades you pick between waves (content/patches/*.js) ---
import hotfix from './patches/hotfix.js';
import moreRam from './patches/more-ram.js';
import refactor from './patches/refactor.js';
import unitTest from './patches/unit-test.js';
import codeReview from './patches/code-review.js';
import garbageCollector from './patches/garbage-collector.js';
import caching from './patches/caching.js';

export const allEnemies = [nullPointer, offByOne, heisenbug, raceCondition, memoryLeak, infiniteLoop, legacyCodebase];
export const allPatches = [hotfix, moreRam, refactor, unitTest, codeReview, garbageCollector, caching];
export { behaviors };

const behaviorNames = Object.keys(behaviors);

function keepValid(list, validate, kind) {
  return list.filter((def) => {
    const errors = validate(def);
    if (errors.length) console.warn(`[bug-night] skipping ${kind} "${def?.id}":\n  ${errors.join('\n  ')}`);
    return errors.length === 0;
  });
}

/** What the game actually loads: only content that passes validation. */
export const enemies = keepValid(allEnemies, (d) => validateEnemy(d, behaviorNames), 'enemy');
export const patches = keepValid(allPatches, validatePatch, 'patch');
