export default {
  id: 'unit-test',
  name: 'Unit Test',
  description: 'A shield that catches the next hit (holds up to 3).',
  author: 'claude',
  apply(player) {
    player.shield = Math.min(3, player.shield + 1);
  },
};
