// Guards every contribution: run `npm test` before opening a pull request.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { allEnemies, allPatches, behaviors } from '../content/index.js';
import { validateEnemy, validatePatch } from '../content/schema.js';

const behaviorNames = Object.keys(behaviors);

async function filesIn(dir) {
  return (await readdir(new URL(`../content/${dir}/`, import.meta.url))).filter((f) => f.endsWith('.js'));
}

for (const [dir, list] of [['enemies', allEnemies], ['patches', allPatches]]) {
  test(`every content/${dir} file is registered in content/index.js`, async () => {
    for (const file of await filesIn(dir)) {
      const mod = await import(`../content/${dir}/${file}`);
      assert.ok(list.includes(mod.default), `content/${dir}/${file} exists but is not imported and listed in content/index.js`);
    }
  });

  test(`content/${dir}: file name matches the id`, async () => {
    for (const file of await filesIn(dir)) {
      const mod = await import(`../content/${dir}/${file}`);
      assert.equal(`${mod.default.id}.js`, file, `content/${dir}/${file} should be named ${mod.default.id}.js`);
    }
  });
}

test('every enemy is valid', () => {
  for (const def of allEnemies) {
    assert.deepEqual(validateEnemy(def, behaviorNames), [], `enemy "${def.id}" has problems`);
  }
});

test('every patch is valid', () => {
  for (const def of allPatches) {
    assert.deepEqual(validatePatch(def), [], `patch "${def.id}" has problems`);
  }
});

test('ids are unique', () => {
  for (const list of [allEnemies, allPatches]) {
    const ids = list.map((d) => d.id);
    assert.equal(new Set(ids).size, ids.length, `duplicate ids: ${ids.join(', ')}`);
  }
});

test('wave 1 can be played: at least one enemy starts on wave 1', () => {
  assert.ok(allEnemies.some((e) => e.minWave === 1));
});

test('the validator catches common mistakes', () => {
  const broken = { id: 'Bad Id', name: 'x', description: 'x', author: 'me', hp: 0, speed: 50, radius: 10, damage: 1, cost: 1, minWave: 1, score: 1, color: 'red', shape: 'blob', behavior: 'teleport' };
  const errors = validateEnemy(broken, behaviorNames).join('\n');
  for (const word of ['id', 'hp', 'color', 'shape', 'behavior']) assert.match(errors, new RegExp(`"${word}"`));
});

test('behaviors run without throwing for every enemy', () => {
  const player = { x: 200, y: 200 };
  const world = { enemies: [], say() {} };
  let seed = 1;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const def of allEnemies) {
    const self = { def, x: 0, y: 0, vx: 0, vy: 0, hp: def.hp, maxHp: def.hp, speed: def.speed, radius: def.radius, alive: true, groupId: 1 };
    world.enemies = [self];
    const ctx = { player, rng, time: 0, world, width: 400, height: 400 };
    behaviors[def.behavior].init?.(self, ctx);
    def.onSpawn?.(self, ctx);
    for (let i = 0; i < 120; i++) {
      ctx.time = i / 60;
      behaviors[def.behavior].update(self, ctx, 1 / 60);
    }
    assert.ok(Number.isFinite(self.x) && Number.isFinite(self.y), `${def.id} ended at a non-finite position`);
    def.onDeath?.(self, ctx);
  }
});
