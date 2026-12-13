// The simulation: player, enemies, shots, effects. No drawing here (see render.js).

import { enemies as enemyDefs, behaviors } from '../../content/index.js';
import { planWave, spawnInterval } from './waves.js';
import { clamp, dist2, mulberry32 } from '../engine/math.js';

const enemyById = new Map(enemyDefs.map((d) => [d.id, d]));
const boss = enemyDefs.find((d) => d.boss);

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
    victory: null,
    spawnTimer: 0,
    score: 0,
    fixed: 0,
    shake: 0,
    nextGroup: 1,
    owned: {},
    killedBy: null,
    say(x, y, text, color = '#e0fbfc') {
      world.texts.push({ x, y, text, color, life: 1 });
    },
  };
  return world;
}

export function startWave(world) {
  world.wave += 1;
  world.queue = planWave(world.wave, enemyDefs, world.seed);
  // Keep the finale in the queue so clearing the regular bugs cannot open the patch menu.
  if (boss && world.wave % boss.minWave === 0) world.queue.push(boss.id);
  world.spawnTimer = 0.8;
  world.say(world.width / 2, world.height / 2 - 40, `WAVE ${world.wave}`, '#ffd166');
}

export const waveCleared = (world) => !world.victory && world.queue.length === 0 && world.enemies.length === 0;

function makeCtx(world) {
  const { player, rng, time, width, height } = world;
  return {
    player, rng, time, world, width, height,
    spawn(id, x, y) {
      const def = enemyById.get(id);
      if (def) spawnEnemy(world, def, this, [x, y]);
    },
    blast(source, target) {
      const { x, y, radius } = target;
      sparks(world, x, y, source.def.color, 30);
      if (dist2(x, y, player.x, player.y) < radius * radius) damagePlayer(world, source.def, 1);
    },
  };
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

// Leave headroom for the HUD and enter within shooting range, on the far side.
function bossPoint({ width, height, player }, radius) {
  let { x, y } = player;
  const headroom = Math.min(100, height / 5);
  const margin = radius + 32;
  if (width >= height) x += x < width / 2 ? 320 : -320;
  else y += y < (height + headroom) / 2 ? 320 : -320;
  return [clamp(x, margin, width - margin), clamp(y, margin + headroom, height - margin)];
}

function spawnEnemy(world, def, ctx, point) {
  const groupId = world.nextGroup++;
  const [x, y] = point ?? (def.boss ? bossPoint(world, def.radius) : edgePoint(world));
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
    behaviors[def.behavior].init?.(e, ctx);
    def.onSpawn?.(e, ctx);
  }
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

export function sparks(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * Math.PI * 2;
    const s = 60 + world.rng() * 180;
    world.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, color });
  }
}

function killEnemy(world, e, ctx) {
  e.alive = false;
  world.fixed += 1;
  world.score += e.def.score;
  sparks(world, e.x, e.y, e.def.color, 14);
  if (e.def.boss) {
    // Only the bugs shed by the boss can still be alive. Clear them without extra points.
    for (const bug of world.enemies) bug.alive = false;
    world.bullets.length = 0;
    world.shake = 12;
    world.victory = { def: e.def, remaining: 2 };
    sparks(world, e.x, e.y, '#ffd166', 60);
    sparks(world, e.x, e.y, '#7df9ff', 60);
  } else {
    world.say(e.x, e.y - 10, `FIXED +${e.def.score}`, e.def.color);
  }
  e.def.onDeath?.(e, ctx);
}

function damagePlayer(world, def, damage) {
  const p = world.player;
  if (p.invuln > 0 || p.hp <= 0) return;
  p.invuln = 1;
  world.shake = 10;
  if (p.shield > 0) {
    p.shield -= 1;
    world.say(p.x, p.y - 24, 'TEST CAUGHT IT', '#90e0ef');
  } else {
    p.hp -= damage;
    world.say(p.x, p.y - 24, `-${damage} HP`, '#ff5d73');
    if (p.hp <= 0) world.killedBy = def;
  }
}

function hitPlayer(world, e) {
  const p = world.player;
  damagePlayer(world, e.def, e.def.damage);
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
  world.time += dt;
  if (world.victory) {
    world.victory.remaining -= dt;
    if (world.victory.remaining <= 0) world.victory = null;
  }
  const p = world.player;
  const ctx = makeCtx(world);

  const [ax, ay] = input.axis();
  p.x = clamp(p.x + ax * p.speed * dt, p.radius, world.width - p.radius);
  p.y = clamp(p.y + ay * p.speed * dt, p.radius, world.height - p.radius);
  p.invuln = Math.max(0, p.invuln - dt);

  if (world.queue.length > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      const def = enemyById.get(world.queue[0]);
      if (!def?.boss || world.enemies.length === 0) {
        world.queue.shift();
        if (def) spawnEnemy(world, def, ctx);
        world.spawnTimer = spawnInterval(world.wave);
      }
    }
  }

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
        e.hp -= p.damage;
        e.flash = 0.08;
        sparks(world, b.x, b.y, e.def.color, 3);
        if (e.hp <= 0) killEnemy(world, e, ctx);
        else e.def.onHit?.(e, ctx);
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
