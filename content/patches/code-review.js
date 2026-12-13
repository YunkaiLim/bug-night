export default {
  id: 'code-review',
  name: 'Code Review',
  description: 'A second pair of eyes: +1 projectile per shot.',
  author: 'claude',
  maxStacks: 4,
  apply(player) {
    player.projectiles += 1;
  },
};
