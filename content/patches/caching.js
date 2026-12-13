export default {
  id: 'caching',
  name: 'Caching',
  description: 'Move 15% faster. Why compute twice?',
  author: 'claude',
  maxStacks: 4,
  apply(player) {
    player.speed *= 1.15;
  },
};
