export default {
  id: 'race-condition',
  name: 'Race Condition',
  description: 'Spawns in pairs. Fix one and the other wins the race.',
  author: 'claude',
  hp: 2,
  speed: 70,
  radius: 9,
  damage: 1,
  cost: 2,
  minWave: 2,
  score: 20,
  color: '#4cc9f0',
  shape: 'diamond',
  behavior: 'chase',
  group: 2,
  onDeath(self, ctx) {
    for (const other of ctx.world.enemies) {
      if (other !== self && other.alive && other.groupId === self.groupId) {
        other.speed *= 1.8;
        other.flash = 0.3;
        ctx.world.say(other.x, other.y - 18, 'WON THE RACE', self.def.color);
      }
    }
  },
};
