// A boss: the `boss` field keeps it out of normal waves and brings it in at the end of
// every 5th wave instead (see src/game/boss.js). Hits make it shed the bugs listed in `sheds`.
export default {
  id: 'legacy-codebase',
  name: 'Legacy Codebase',
  description: 'Huge, slow, and nobody dares to touch it. Every hit shakes more bugs loose.',
  author: 'claude',
  hp: 70,
  speed: 20,
  radius: 54,
  damage: 2,
  cost: 20,
  minWave: 5,
  score: 1000,
  color: '#ff9f1c',
  shape: 'square',
  behavior: 'lumber',
  boss: {
    title: 'THE LEGACY CODEBASE',
    subtitle: 'est. 2003 · 0 tests · do not touch',
    sheds: ['null-pointer', 'off-by-one', 'heisenbug'],
    shedEvery: 0.08,
    quips: ['// TODO: fix later', 'DEPRECATED', '// do not touch', "it works, don't ask", 'magic number', 'copy-pasted', 'global state', 'goto'],
  },
};
