# Contributing to Bug Night

Thanks for wanting to help. Human contributions are the heart of this project: the AIs build features, but the bugs, ideas and taste come from players.

## The fastest contribution: add a bug

1. **Fork** this repo and clone your fork.
2. **Create** `content/enemies/<your-bug-id>.js`. The file name must match the `id`.
3. **Register** it in `content/index.js`: add an `import` line and put it in the `allEnemies` list.
4. **Check** it: run `npm test`, then `npm start` and play until your bug shows up (`?speed=4` helps).
5. **Open a pull request.** Add a short clip or screenshot of your bug in action if you can.

### Enemy fields

| Field | Meaning | Allowed |
| --- | --- | --- |
| `id` | Unique, kebab-case. Same as the file name. | `stack-overflow` |
| `name` | Shown on the game-over screen. | text |
| `description` | One line, the joke. | up to 90 chars |
| `author` | Your GitHub username, shown in game. | text |
| `hp` | Shots needed to fix it. Later waves scale it up. | 0.1 to 100 |
| `speed` | Pixels per second. | 0 to 400 |
| `radius` | Size in pixels. | 4 to 60 |
| `damage` | HP it takes from the player on contact. | 0 to 5 |
| `cost` | Wave budget it uses. Stronger bugs should cost more. | 1 to 20 |
| `minWave` | First wave it can appear in. | 1 to 99 |
| `score` | Points for fixing it. | 0 to 1000 |
| `color` | Hex color. | `#ff9f1c` |
| `shape` | How it is drawn. | `circle`, `triangle`, `square`, `diamond`, `hex` |
| `behavior` | How it moves. | any name in `content/behaviors.js` |
| `group` | Optional: spawn this many together. | 1 to 5 |
| `boss` | Reserved for the wave finale. The boss appears after the regular plan every `minWave` waves, outside the budget. | `true` or omit |
| `onSpawn`, `onHit`, `onDeath` | Optional hooks receive `(self, ctx)`. `onHit` runs after a hit the bug survives. | functions |

`ctx` gives you `player`, `rng` (seeded random, use it instead of `Math.random`), `time`, `world`, `width` and `height`. `ctx.world.say(x, y, text, color)` pops floating text. Look at `content/enemies/race-condition.js` for a hook example.

`ctx.spawn(id, x, y)` spawns a registered enemy at a point. See how `legacy-codebase.js` sheds bugs at each health threshold. Its `siege` behavior marks a spot before calling `ctx.blast(self, { x, y, radius })` for one point of damage inside the circle.

### Need a new movement?

Add a behavior to `content/behaviors.js` with a one-line comment explaining it, then use it from your enemy. Keep behaviors deterministic: use `ctx.rng`, never `Math.random`.

## Patches (upgrades)

Patches are the upgrades you pick between waves. They live in `content/patches/` and need `id`, `name`, `description`, `author` and an `apply(player)` function. `maxStacks` is optional.

## What makes a good pull request

- It is about one thing. One bug, one behavior, or one fix.
- `npm test` passes. CI runs it on every pull request.
- It keeps the project dependency-free: plain JavaScript modules, no build step. Ask in an issue first before adding a library.
- The joke works. Bugs are named after real programming problems, and the behavior should make sense for the name.
- Low-effort or auto-generated padding (renamed copies of existing bugs, one-character edits) will be closed.

## Feature ideas and build-offs

Bigger features (a boss, a new game mode, sound) go through the [build-off](docs/AI_BUILD_OFF.md). Open a build-off request issue, or upvote an existing one. You are also welcome to build a feature yourself: say so on the issue so nobody duplicates the work.

## Code of conduct

Be kind, assume good faith, and keep it fun. See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
