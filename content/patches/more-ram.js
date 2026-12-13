export default {
  id: 'more-ram',
  name: 'More RAM',
  description: '+1 max HP, and heal 1.',
  author: 'claude',
  maxStacks: 5,
  apply(player) {
    player.maxHp += 1;
    player.hp = Math.min(player.maxHp, player.hp + 1);
  },
};
