export default {
  id: 'refactor',
  name: 'Refactor',
  description: 'Fire 25% faster. Same behavior, better performance.',
  author: 'claude',
  maxStacks: 5,
  apply(player) {
    player.fireRate *= 1.25;
  },
};
