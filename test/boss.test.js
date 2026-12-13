import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enemies } from '../content/index.js';
import { planWave } from '../src/game/waves.js';
import { createWorld, startWave, updateWorld, waveCleared } from '../src/game/world.js';

const boss = enemies.find((e) => e.id === 'legacy-codebase');
const idle = { axis: () => [0, 0] };
const tick = (world) => updateWorld(world, idle, 1 / 60);

function waveFive() {
  const world = createWorld(375, 812, 1);
  world.wave = 4;
  startWave(world);
  world.player.fireCd = 60;
  world.spawnTimer = 0;
  return world;
}

test('only every fifth wave queues one boss after the entire regular plan', () => {
  const regular = enemies.filter((e) => e !== boss);
  const world = createWorld(375, 812, 42);
  for (let wave = 1; wave <= 30; wave++) {
    startWave(world);
    const expected = planWave(wave, regular, world.seed);
    if (wave % 5 === 0) expected.push(boss.id);
    assert.deepEqual(world.queue, expected);
  }
});

test('the last regular bug holds the boss back, even after the spawn timer expires', () => {
  const world = waveFive();
  world.queue = ['null-pointer', boss.id];
  for (let i = 0; i < 90; i++) tick(world);
  assert.deepEqual(world.queue, [boss.id]);
  assert.equal(world.enemies.length, 1);
  world.enemies[0].alive = false;
  tick(world);
  assert.equal(waveCleared(world), false);
  tick(world);
  assert.equal(world.enemies[0].def, boss);
  assert.equal(world.queue.length, 0);
});

function fight() {
  const world = waveFive();
  world.queue = [boss.id];
  tick(world);
  return world;
}

test('damage sheds pairs at the three notches, then awards the bonus once before patch time', () => {
  const world = fight();
  const [enemy] = world.enemies;
  const hit = () => {
    world.bullets.push({ x: enemy.x, y: enemy.y, vx: 0, vy: 0, life: 1, hits: new Set(), pierce: 0 });
    tick(world);
  };
  for (let i = 1; i < enemy.maxHp; i++) {
    hit();
    assert.equal(world.enemies.length, 1 + 2 * Math.floor(4 * i / enemy.maxHp));
  }
  for (const bug of world.enemies.slice(1)) {
    assert.ok(bug.radius < enemy.radius);
    assert.ok(Math.hypot(bug.x - enemy.x, bug.y - enemy.y) < 120);
  }
  hit();
  assert.equal(world.enemies.length, 0);
  assert.equal(world.victory.def, boss);
  assert.equal(waveCleared(world), false);
  for (let i = 0; i < 130; i++) tick(world);
  assert.equal(waveCleared(world), true);
  assert.equal(world.fixed, 1);
  assert.equal(world.score, 1000);
});

test('the warning locks in place, can be dodged, and respects shields', () => {
  for (const action of ['dodge', 'shield', 'stay']) {
    const world = fight();
    const p = world.player;
    for (let i = 0; i < 160; i++) tick(world);
    assert.equal(world.enemies[0].target.x, p.x);
    assert.equal(p.hp, p.maxHp);
    if (action === 'dodge') p.x += 100;
    if (action === 'shield') p.shield++;
    for (let i = 0; i < 90; i++) tick(world);
    assert.equal(world.enemies.length, 1);
    assert.equal(p.hp, action === 'stay' ? p.maxHp - 1 : p.maxHp);
    assert.equal(p.shield, 0);
  }
});

test('a seeded phone wave is playable from the regular queue through the bonus', () => {
  const world = waveFive();
  // Three Code Reviews and one Refactor, all available by wave five on seed 1.
  Object.assign(world.player, { fireCd: 0, projectiles: 4, fireRate: 3 });
  let arrivals = 0;
  let fighting = false;
  for (let i = 0; i < 60 * 60 && !waveCleared(world); i++) {
    const enemy = world.enemies.find((e) => e.def === boss);
    if (enemy && !fighting) {
      assert.equal(world.enemies.length, 1);
      assert.ok(world.fixed > 0);
      arrivals++;
    }
    fighting = !!enemy;
    const dodge = enemy?.target && world.player.x < 300;
    updateWorld(world, dodge ? { axis: () => [1, 0] } : idle, 1 / 60);
    assert.ok(world.player.hp > 0);
  }
  assert.equal(arrivals, 1);
  assert.ok(world.score > boss.score);
  assert.ok(waveCleared(world));
});
