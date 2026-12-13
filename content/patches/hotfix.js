export default {
  id: 'hotfix',
  name: 'Hotfix',
  description: 'Restore 2 HP. Ship it, we will test in production.',
  author: 'claude',
  apply(player) {
    player.hp = Math.min(player.maxHp, player.hp + 2);
  },
};
