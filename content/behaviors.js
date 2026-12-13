// Movement behaviors that enemy files refer to by name (`behavior: 'chase'`).
//
// A behavior is { init?(self, ctx), update(self, ctx, dt) }.
//   self – the live enemy: x, y, vx, vy, hp, maxHp, speed, radius, def (its content file)
//   ctx  – { player, rng, time, world, width, height }
//   dt   – seconds since the last frame
//
// Want a new movement? Add it here, give it a short comment, and use it from your enemy file.

import { norm } from '../src/engine/math.js';

function moveToward(self, tx, ty, speed, dt) {
  const [nx, ny] = norm(tx - self.x, ty - self.y);
  self.x += nx * speed * dt;
  self.y += ny * speed * dt;
}

export const behaviors = {
  /** Straight at the player. */
  chase: {
    update(self, ctx, dt) {
      moveToward(self, ctx.player.x, ctx.player.y, self.speed, dt);
    },
  },

  /** Toward the player, weaving side to side. */
  zigzag: {
    init(self, ctx) {
      self.phase = ctx.rng() * Math.PI * 2;
    },
    update(self, ctx, dt) {
      const [nx, ny] = norm(ctx.player.x - self.x, ctx.player.y - self.y);
      const wobble = Math.sin(ctx.time * 6 + self.phase);
      // (-ny, nx) is perpendicular to the direction of travel.
      self.x += (nx - ny * wobble) * self.speed * dt;
      self.y += (ny + nx * wobble) * self.speed * dt;
    },
  },

  /** Circles the player and slowly tightens the loop. You can't outrun it, only fix it. */
  orbit: {
    init(self, ctx) {
      self.angle = Math.atan2(self.y - ctx.player.y, self.x - ctx.player.x);
      self.orbitR = Math.hypot(self.x - ctx.player.x, self.y - ctx.player.y);
    },
    update(self, ctx, dt) {
      self.orbitR = Math.max(0, self.orbitR - self.speed * 0.3 * dt);
      self.angle += (self.speed / Math.max(40, self.orbitR)) * dt;
      self.x = ctx.player.x + Math.cos(self.angle) * self.orbitR;
      self.y = ctx.player.y + Math.sin(self.angle) * self.orbitR;
    },
  },

  /** Hops in bursts, aiming one tile off the player. Classic off-by-one. */
  hop: {
    init(self) {
      self.hopTimer = 0.4;
    },
    update(self, ctx, dt) {
      self.hopTimer -= dt;
      if (self.hopTimer <= 0) {
        self.hopTimer = 0.55;
        const tile = 36;
        const ox = (ctx.rng() < 0.5 ? -1 : 1) * tile;
        const oy = (ctx.rng() < 0.5 ? -1 : 1) * tile;
        const [nx, ny] = norm(ctx.player.x + ox - self.x, ctx.player.y + oy - self.y);
        self.vx = nx * self.speed * 3;
        self.vy = ny * self.speed * 3;
      }
      const drag = Math.exp(-6 * dt);
      self.vx *= drag;
      self.vy *= drag;
      self.x += self.vx * dt;
      self.y += self.vy * dt;
    },
  },

  /** Heavy steps toward the player: a lurch, a pause, a lurch. For big, slow things. */
  lumber: {
    update(self, ctx, dt) {
      const step = Math.max(0, Math.sin(ctx.time * 3));
      moveToward(self, ctx.player.x, ctx.player.y, self.speed * (0.3 + 2 * step * step), dt);
    },
  },

  /** Slow chase that keeps growing, in size and in HP, until it is fixed. */
  grow: {
    update(self, ctx, dt) {
      moveToward(self, ctx.player.x, ctx.player.y, self.speed, dt);
      if (self.radius < self.def.radius * 3) {
        self.radius += 3 * dt;
        self.hp += 0.3 * dt;
        self.maxHp += 0.3 * dt;
      }
    },
  },
};
