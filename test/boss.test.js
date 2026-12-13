import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allEnemies, behaviors, enemies } from '../content/index.js';
import { validateEnemy } from '../content/schema.js';
import { planWave } from '../src/game/waves.js';
import { bossHpScale, bossReward, crossedEnrage, isBossWave, pickBoss, shedsCrossed } from '../src/game/boss.js';
import { createWorld, startWave, updateWorld, waveCleared } from '../src/game/world.js';

const bosses = enemies.filter((e) => e.boss);
const byId = new Map(allEnemies.map((e) => [e.id, e]));

test('every 5th wave is a boss wave, and only those', () => {
  for (const wave of [5, 10, 15, 50]) assert.ok(isBossWave(wave), `wave ${wave} should have a boss`);
  for (const wave of [0, 1, 2, 3, 4, 6, 9, 11, 14, 16]) assert.ok(!isBossWave(wave), `wave ${wave} should not have a boss`);
});

test('the Legacy Codebase ends every boss wave', () => {
  for (const wave of [5, 10, 15, 20]) assert.equal(pickBoss(wave, enemies)?.id, 'legacy-codebase');
  for (const wave of [1, 4, 6, 12]) assert.equal(pickBoss(wave, enemies), null);
});

test('bosses never show up in the normal mix of a wave', () => {
  for (let wave = 1; wave <= 30; wave++) {
    for (const id of planWave(wave, enemies, 11)) assert.ok(!byId.get(id).boss, `boss ${id} planned into wave ${wave}`);
  }
});

test('bosses shed real, non-boss enemies', () => {
  assert.ok(bosses.length > 0, 'there should be at least one boss');
  for (const boss of bosses) {
    for (const id of boss.boss.sheds) {
      assert.ok(byId.has(id), `${boss.id} sheds "${id}", which is not an enemy`);
      assert.ok(!byId.get(id).boss, `${boss.id} sheds another boss "${id}"`);
    }
  }
});

test('the validator catches a broken boss field', () => {
  const base = { ...byId.get('legacy-codebase') };
  const names = Object.keys(behaviors);
  assert.deepEqual(validateEnemy(base, names), []);
  assert.match(validateEnemy({ ...base, boss: 'yes' }, names).join('\n'), /"boss"/);
  const bad = { ...base, boss: { title: 7, sheds: [], shedEvery: 2, quips: 'no' } };
  const errors = validateEnemy(bad, names).join('\n');
  for (const key of ['boss.title', 'boss.sheds', 'boss.shedEvery', 'boss.quips']) assert.ok(errors.includes(`"${key}"`), `missing error for ${key}`);
});

test('shedding: one shed per chunk of HP lost, none on the killing blow', () => {
  // Shed every 10%: a hit from 100 to 91 crosses nothing, 91 to 89 crosses the 90 line.
  assert.equal(shedsCrossed(100, 91, 100, 0.1), 0);
  assert.equal(shedsCrossed(91, 89, 100, 0.1), 1);
  assert.equal(shedsCrossed(89, 55, 100, 0.1), 3); // a big hit crosses 80, 70 and 60
  assert.equal(shedsCrossed(5, 0, 100, 0.1), 0);
  assert.equal(shedsCrossed(5, -3, 100, 0.1), 0);
  // Chipping it down one point at a time sheds at every line above zero: 90, 80 ... 10.
  let total = 0;
  for (let hp = 100; hp > 1; hp--) total += shedsCrossed(hp, hp - 1, 100, 0.1);
  assert.equal(total, 9);
});

test('the boss enrages exactly once, at half HP', () => {
  let count = 0;
  for (let hp = 80; hp > 0; hp -= 0.7) if (crossedEnrage(hp, hp - 0.7, 80)) count += 1;
  assert.equal(count, 1);
});

test('later bosses are tougher and pay more', () => {
  assert.equal(bossReward(1000, 5), 1000);
  assert.equal(bossReward(1000, 10), 2000);
  assert.equal(bossHpScale(5), 1);
  assert.ok(bossHpScale(10) > bossHpScale(5) && bossHpScale(15) > bossHpScale(10));
});

const still = { axis: () => [0, 0] };

/** Plays `wave` with a player who cannot lose. Returns what happened along the way. */
function playWave(wave, seed = 3) {
  const world = createWorld(375, 812, seed);
  world.wave = wave - 1;
  startWave(world);
  Object.assign(world.player, { hp: 1e6, maxHp: 1e6, damage: 2, fireRate: 6 });
  const seen = { phases: [world.boss?.phase], bugsLeftWhenBossCame: null, shed: new Set(), shedAliveAtKill: null, scoreBefore: 0, scoreAfter: 0, enraged: false };
  for (let i = 0; i < 60 * 240 && !waveCleared(world); i++) {
    const before = world.boss?.phase;
    const score = world.score;
    updateWorld(world, still, 1 / 60);
    const boss = world.boss;
    if (!boss) continue;
    if (boss.phase !== before) seen.phases.push(boss.phase);
    if (boss.phase === 'incoming' && before === 'waiting') seen.bugsLeftWhenBossCame = world.queue.length + world.enemies.length;
    if (boss.enemy) for (const e of world.enemies) if (e.shedBy === boss.enemy) seen.shed.add(e);
    if (boss.enraged) seen.enraged = true;
    if (boss.phase === 'defeated' && before === 'fight') {
      seen.scoreBefore = score;
      seen.scoreAfter = world.score;
      seen.shedAliveAtKill = [...seen.shed].filter((e) => e.alive).length;
    }
  }
  return { world, seen };
}

test('a boss wave: normal bugs first, then the boss, which sheds bugs and pays out big', () => {
  const { world, seen } = playWave(5);
  assert.ok(waveCleared(world), 'the wave should end');
  assert.deepEqual(seen.phases, ['waiting', 'incoming', 'fight', 'defeated', 'done']);
  assert.equal(seen.bugsLeftWhenBossCame, 0, 'the boss should wait for the normal bugs');
  assert.ok(seen.shed.size >= 5, `hits should shed smaller bugs (shed ${seen.shed.size})`);
  for (const e of seen.shed) assert.ok(e.radius < byId.get('legacy-codebase').radius / 2, `${e.def.id} is not a smaller bug`);
  assert.ok(seen.enraged, 'the boss should enrage at half HP');
  assert.equal(seen.shedAliveAtKill, 0, 'its shed bugs go down with it');
  assert.ok(seen.scoreAfter - seen.scoreBefore >= 1000, 'fixing the boss is worth at least 1000 points');
});

test('later boss waves get the boss too; other waves do not', () => {
  assert.ok(playWave(10).seen.phases.includes('defeated'));
  const { world } = playWave(4);
  assert.equal(world.boss, null);
  assert.ok(waveCleared(world));
});
