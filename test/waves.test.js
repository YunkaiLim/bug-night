import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enemies, patches } from '../content/index.js';
import { offerPatches, planWave, waveBudget } from '../src/game/waves.js';
import { mulberry32 } from '../src/engine/math.js';

const byId = new Map(enemies.map((e) => [e.id, e]));

test('the same seed plans the same wave', () => {
  for (let wave = 1; wave <= 10; wave++) assert.deepEqual(planWave(wave, enemies, 42), planWave(wave, enemies, 42));
});

test('waves stay within budget and only use unlocked enemies', () => {
  for (let wave = 1; wave <= 30; wave++) {
    const plan = planWave(wave, enemies, 7);
    assert.ok(plan.length > 0, `wave ${wave} is empty`);
    const cost = plan.reduce((sum, id) => sum + byId.get(id).cost, 0);
    assert.ok(cost <= waveBudget(wave), `wave ${wave} costs ${cost} > ${waveBudget(wave)}`);
    for (const id of plan) assert.ok(byId.get(id).minWave <= wave, `${id} appeared before its minWave`);
  }
});

test('patch offers are distinct and skip maxed patches', () => {
  const rng = mulberry32(3);
  const maxed = patches.find((p) => p.maxStacks !== undefined);
  const owned = { [maxed.id]: maxed.maxStacks };
  for (let i = 0; i < 50; i++) {
    const offer = offerPatches(patches, owned, rng);
    assert.equal(new Set(offer.map((p) => p.id)).size, offer.length);
    assert.ok(!offer.includes(maxed), `${maxed.id} offered after reaching maxStacks`);
    assert.ok(offer.length <= 3);
  }
});
