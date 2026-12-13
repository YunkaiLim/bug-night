export default {
  id: 'garbage-collector',
  name: 'Garbage Collector',
  description: 'Shots pass through one more bug.',
  author: 'claude',
  maxStacks: 3,
  apply(player) {
    player.pierce += 1;
  },
};
