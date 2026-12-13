// The simulation: player, enemies, shots, effects. No drawing here (see render.js).

import { enemies as enemyDefs, behaviors } from '../../content/index.js';
import { planWave, spawnInterval } from './waves.js';
import {
  BANNER_TIME,
  HIT_STOP,
  MAX_SHED_ALIVE,
  VICTORY_TIME,
  WARNING_TIME,
  bossHpScale,
  bossReward,
  crossedEnrage,
  pickBoss,
  shedBatch,
  shedsCrossed,
} from './boss.js';
import { clamp, dist2, mulberry32, pick } from '../engine/math.js';

const enemyById = new Map(enemyDefs.map((d) => [d.id, d]));

export function createPlayer(width, height) {
  return {
    x: width / 2,
    y: height / 2,
    radius: 12,
    speed: 210,
    hp: 5,
    maxHp: 5,
    shield: 0,
    fireRate: 2.4, // shots per second
    fireCd: 0,
    range: 380,
    bulletSpeed: 540,
    projectiles: 1,
    pierce: 0,
    damage: 1,
    invuln: 0,
  };
}

export function createWorld(width, height, seed) {
  const world = {
    width,
    height,
    seed,
    rng: mulberry32(seed),
    time: 0,
    player: createPlayer(width, height),
    enemies: [],
    bullets: [],
    particles: [],
    texts: [],
    wave: 0,
    queue: [],
    spawnTimer: 0,
    score: 0,
    fixed: 0,
    shake: 0,
    nextGroup: 1,
    owned: {},
    killedBy: null,
    boss: null, // the boss fight of this wave, if any (see startWave)
    hitStop: 0, // seconds the simulation stays frozen for impact
    say(x, y, text, color = '#e0fbfc', size) {
      world.texts.push({ x, y, text, color, life: 1, size });
    },
  };
  return world;
}

export function startWave(world) {
  world.wave += 1;
  world.queue = planWave(world.wave, enemyDefs, world.seed);
  world.spawnTimer = 0.8;
  world.say(world.width / 2, world.height / 2 - 40, `WAVE ${world.wave}`, '#ffd166');
  const bossDef = pickBoss(world.wave, enemyDefs);
  world.boss = bossDef
    ? {
        def: bossDef,
        // waiting -> incoming (warning + banner) -> fight -> defeated (celebration) -> done
        phase: 'waiting',
        timer: 0,
        banner: 0, // seconds left on the name banner
        enemy: null, // the boss itself, once it has arrived
        trailHp: 0, // lags behind its HP, for the damage trail on the health bar
        entering: 0, // +1 walking in from the top, -1 from the bottom, 0 once on screen
        enraged: false,
        reward: 0,
        fireworks: 0,
      }
    : null;
  if (bossDef) world.say(world.width / 2, world.height / 2 - 10, `${bossDef.name} at the end of this wave`, bossDef.color);
}

export const waveCleared = (world) =>
  world.queue.length === 0 && world.enemies.length === 0 && (!world.boss || world.boss.phase === 'done');

function makeCtx(world) {
  return { player: world.player, rng: world.rng, time: world.time, world, width: world.width, height: world.height };
}

function edgePoint(world) {
  const { width: w, height: h, rng, player } = world;
  const m = 30;
  for (let tries = 0; tries < 8; tries++) {
    const side = Math.floor(rng() * 4);
    const t = rng();
    const p = side === 0 ? [t * w, -m] : side === 1 ? [w + m, t * h] : side === 2 ? [t * w, h + m] : [-m, t * h];
    if (dist2(p[0], p[1], player.x, player.y) > 200 * 200) return p;
  }
  return [-m, -m];
}

/** Spawns `def` (a whole group) at `at`, or at a random screen edge. Returns the new enemies. */
function spawnEnemy(world, def, ctx, at = edgePoint(world)) {
  const groupId = world.nextGroup++;
  const [x, y] = at;
  const spawned = [];
  // Later waves send faster bugs, and from wave 5 on, tougher ones.
  const speedScale = 1 + 0.05 * (world.wave - 1);
  const hpScale = 1 + 0.12 * Math.max(0, world.wave - 4);
  for (let i = 0; i < (def.group ?? 1); i++) {
    const e = {
      def,
      x: x + i * 24,
      y: y + i * 24,
      vx: 0,
      vy: 0,
      hp: def.hp * hpScale,
      maxHp: def.hp * hpScale,
      speed: def.speed * speedScale,
      radius: def.radius,
      alive: true,
      flash: 0,
      spin: world.rng() * Math.PI * 2,
      groupId,
    };
    world.enemies.push(e);
    spawned.push(e);
    behaviors[def.behavior].init?.(e, ctx);
    def.onSpawn?.(e, ctx);
  }
  return spawned;
}

function nearestEnemy(world, x, y, range) {
  let best = null;
  let bestD = range * range;
  for (const e of world.enemies) {
    const d = dist2(x, y, e.x, e.y);
    if (e.alive && d < bestD) {
      best = e;
      bestD = d;
    }
  }
  return best;
}

function fire(world, p, target) {
  const base = Math.atan2(target.y - p.y, target.x - p.x);
  for (let i = 0; i < p.projectiles; i++) {
    const a = base + (i - (p.projectiles - 1) / 2) * 0.13;
    world.bullets.push({
      x: p.x,
      y: p.y,
      vx: Math.cos(a) * p.bulletSpeed,
      vy: Math.sin(a) * p.bulletSpeed,
      life: 1.2,
      pierce: p.pierce,
      hits: new Set(),
    });
  }
}

export function sparks(world, x, y, color, count, power = 1) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * Math.PI * 2;
    const s = (60 + world.rng() * 180) * power;
    world.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, color });
  }
}

function killEnemy(world, e, ctx) {
  e.alive = false;
  world.fixed += 1;
  const isBoss = world.boss !== null && world.boss.enemy === e;
  const points = isBoss ? bossReward(e.def.score, world.wave) : e.def.score;
  world.score += points;
  sparks(world, e.x, e.y, e.def.color, 14);
  if (isBoss) defeatBoss(world, e, points, ctx);
  else world.say(e.x, e.y - 10, `FIXED +${points}`, e.def.color);
  e.def.onDeath?.(e, ctx);
}

// --- Boss fight ---------------------------------------------------------------
// The phases live in world.boss (see startWave); the numbers live in boss.js.

const VICTORY_COLORS = ['#ffd166', '#7df9ff', '#06d6a0', '#ff5d73', '#b388ff', '#ff9f1c'];

function updateBoss(world, ctx, dt) {
  const boss = world.boss;
  if (!boss) return;
  boss.banner = Math.max(0, boss.banner - dt);
  const e = boss.enemy;
  switch (boss.phase) {
    case 'waiting':
      // The boss comes after the normal bugs of the wave: all spawned, all fixed.
      if (world.queue.length === 0 && !world.enemies.some((m) => m.alive)) {
        boss.phase = 'incoming';
        boss.timer = WARNING_TIME;
        boss.banner = BANNER_TIME;
        world.shake = Math.max(world.shake, 6);
      }
      break;
    case 'incoming':
      boss.timer -= dt;
      if (boss.timer <= 0) arriveBoss(world, ctx);
      break;
    case 'fight':
      if (boss.entering !== 0) {
        // Walk in from off screen before the slow lumbering takes over.
        const onScreen = boss.entering > 0 ? e.y >= e.radius + 30 : e.y <= world.height - e.radius - 30;
        if (onScreen) boss.entering = 0;
        else e.y += boss.entering * 80 * dt;
      }
      boss.trailHp = Math.max(e.hp, boss.trailHp - e.maxHp * 0.3 * dt);
      break;
    case 'defeated':
      boss.timer -= dt;
      boss.trailHp = Math.max(0, boss.trailHp - e.maxHp * 0.6 * dt);
      boss.fireworks -= dt;
      if (boss.fireworks <= 0 && boss.timer > 0.6) {
        boss.fireworks = 0.3;
        const x = world.width * (0.15 + world.rng() * 0.7);
        const y = world.height * (0.15 + world.rng() * 0.45);
        sparks(world, x, y, pick(world.rng, VICTORY_COLORS), 22, 1.4);
      }
      if (boss.timer <= 0) boss.phase = 'done';
      break;
  }
}

function arriveBoss(world, ctx) {
  const boss = world.boss;
  const r = boss.def.radius;
  // Enter from the half of the screen the player is not in.
  const fromTop = world.player.y >= world.height / 2;
  const [e] = spawnEnemy(world, boss.def, ctx, [world.width / 2, fromTop ? -r : world.height + r]);
  e.hp *= bossHpScale(world.wave);
  e.maxHp = e.hp;
  boss.enemy = e;
  boss.trailHp = e.hp;
  boss.entering = fromTop ? 1 : -1;
  boss.phase = 'fight';
  world.shake = Math.max(world.shake, 14);
}

/** Called for every hit on the boss: maybe enrage, maybe shed some bugs. */
function hitBoss(world, e, hpBefore, ctx) {
  const boss = world.boss;
  if (crossedEnrage(hpBefore, e.hp, e.maxHp)) {
    boss.enraged = true;
    e.speed *= 1.7;
    world.shake = Math.max(world.shake, 12);
    world.say(e.x, e.y - e.radius - 30, 'SPAGHETTI MODE!', '#ff5d73', 22);
  }
  const count = shedsCrossed(hpBefore, e.hp, e.maxHp, boss.def.boss.shedEvery) * shedBatch(boss.enraged);
  let shed = 0;
  for (let i = 0; i < count; i++) if (shedBug(world, e, ctx)) shed += 1;
  const quips = boss.def.boss.quips;
  if (shed > 0 && quips) world.say(e.x, e.y + e.radius + 14, pick(world.rng, quips), boss.def.color, 14);
}

/** Pops one smaller bug out of the boss, on the side away from the player. */
function shedBug(world, e, ctx) {
  if (world.enemies.filter((m) => m.alive && m.shedBy === e).length >= MAX_SHED_ALIVE) return false;
  const ids = world.boss.def.boss.sheds.filter((id) => enemyById.has(id) && !enemyById.get(id).boss);
  if (ids.length === 0) return false;
  const def = enemyById.get(pick(world.rng, ids));
  const away = Math.atan2(e.y - world.player.y, e.x - world.player.x);
  const a = away + (world.rng() - 0.5) * Math.PI;
  const d = e.radius + def.radius + 4;
  const x = e.x + Math.cos(a) * d;
  const y = e.y + Math.sin(a) * d;
  for (const m of spawnEnemy(world, def, ctx, [x, y])) m.shedBy = e;
  sparks(world, x, y, def.color, 8);
  return true;
}

function defeatBoss(world, e, points, ctx) {
  const boss = world.boss;
  boss.phase = 'defeated';
  boss.timer = VICTORY_TIME;
  boss.reward = points;
  boss.fireworks = HIT_STOP;
  world.hitStop = HIT_STOP;
  world.shake = 28;
  for (const color of VICTORY_COLORS) sparks(world, e.x, e.y, color, 24, 1.8);
  world.say(clamp(e.x, 60, world.width - 60), clamp(e.y - 20, 40, world.height - 40), `+${points}`, '#ffd166', 30);
  // Everything it shed goes down with it.
  for (const m of world.enemies) if (m.alive && m.shedBy === e) killEnemy(world, m, ctx);
}

function hitPlayer(world, e) {
  const p = world.player;
  p.invuln = 1;
  world.shake = 10;
  if (p.shield > 0) {
    p.shield -= 1;
    world.say(p.x, p.y - 24, 'TEST CAUGHT IT', '#90e0ef');
  } else {
    p.hp -= e.def.damage;
    world.say(p.x, p.y - 24, `-${e.def.damage} HP`, '#ff5d73');
    if (p.hp <= 0) world.killedBy = e.def;
  }
  // Knock the bug back so one touch is one hit.
  if ('orbitR' in e) {
    e.orbitR += 80;
  } else {
    const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
    e.x += ((e.x - p.x) / d) * 70;
    e.y += ((e.y - p.y) / d) * 70;
  }
}

/** Effects keep animating even while the game waits on a menu. */
export function updateEffects(world, dt) {
  for (const q of world.particles) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vx *= Math.exp(-4 * dt);
    q.vy *= Math.exp(-4 * dt);
    q.life -= dt * 2;
  }
  for (const t of world.texts) {
    t.y -= 30 * dt;
    t.life -= dt;
  }
  world.particles = world.particles.filter((q) => q.life > 0);
  world.texts = world.texts.filter((t) => t.life > 0);
  world.shake = Math.max(0, world.shake - 40 * dt);
}

export function updateWorld(world, input, dt) {
  if (world.hitStop > 0) {
    // Impact freeze: everything holds still, sparks drift in slow motion.
    world.hitStop -= dt;
    updateEffects(world, dt * 0.15);
    return;
  }
  world.time += dt;
  const p = world.player;
  const ctx = makeCtx(world);

  const [ax, ay] = input.axis();
  p.x = clamp(p.x + ax * p.speed * dt, p.radius, world.width - p.radius);
  p.y = clamp(p.y + ay * p.speed * dt, p.radius, world.height - p.radius);
  p.invuln = Math.max(0, p.invuln - dt);

  if (world.queue.length > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      const def = enemyById.get(world.queue.shift());
      if (def) spawnEnemy(world, def, ctx);
      world.spawnTimer = spawnInterval(world.wave);
    }
  }
  updateBoss(world, ctx, dt);

  p.fireCd -= dt;
  if (p.fireCd <= 0) {
    const target = nearestEnemy(world, p.x, p.y, p.range);
    if (target) {
      fire(world, p, target);
      p.fireCd = 1 / p.fireRate;
    } else {
      p.fireCd = 0;
    }
  }

  for (const e of world.enemies) {
    if (!e.alive) continue;
    behaviors[e.def.behavior].update(e, ctx, dt);
    e.flash = Math.max(0, e.flash - dt);
    e.spin += dt * 2;
    const r = e.radius + p.radius;
    if (p.invuln <= 0 && p.hp > 0 && dist2(e.x, e.y, p.x, p.y) < r * r) hitPlayer(world, e);
  }

  for (const b of world.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    for (const e of world.enemies) {
      if (!e.alive || b.hits.has(e)) continue;
      const r = e.radius + 4;
      if (dist2(b.x, b.y, e.x, e.y) < r * r) {
        b.hits.add(e);
        const hpBefore = e.hp;
        e.hp -= p.damage;
        e.flash = 0.08;
        sparks(world, b.x, b.y, e.def.color, 3);
        if (world.boss !== null && world.boss.enemy === e) hitBoss(world, e, hpBefore, ctx);
        if (e.hp <= 0) killEnemy(world, e, ctx);
        if (b.pierce-- <= 0) {
          b.life = 0;
          break;
        }
      }
    }
  }

  const pad = 80;
  world.bullets = world.bullets.filter(
    (b) => b.life > 0 && b.x > -pad && b.y > -pad && b.x < world.width + pad && b.y < world.height + pad,
  );
  world.enemies = world.enemies.filter((e) => e.alive);
  updateEffects(world, dt);
}
