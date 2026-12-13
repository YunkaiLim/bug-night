export default {
  id: 'legacy-codebase',
  name: 'Legacy Codebase',
  description: 'Nobody dares to touch it. Every fix uncovers two more bugs.',
  author: 'gpt',
  boss: true,
  hp: 52,
  speed: 36,
  radius: 54,
  damage: 2,
  cost: 20,
  minWave: 5,
  score: 1000,
  color: '#ff5277',
  shape: 'hex',
  behavior: 'siege',
  onSpawn(self, ctx) {
    self.arrived = ctx.time;
    self.shells = 3;
  },
  onHit(self, ctx) {
    // Each notch on the health bar releases one pair, even with piercing shots.
    if (self.hp > self.maxHp * self.shells / 4) return;
    self.shells--;
    const angle = Math.atan2(ctx.player.y - self.y, ctx.player.x - self.x);
    for (const side of [-1, 1]) {
      const a = angle + side * 1.15;
      const r = self.radius + 14;
      ctx.spawn('null-pointer', self.x + Math.cos(a) * r, self.y + Math.sin(a) * r);
    }
    ctx.world.say(self.x, self.y - self.radius - 12, '2 NEW BUGS!', '#ffd166');
  },
};
