# Bug Night

**You vote. Three AIs build it. You play all three versions. The best one ships.**

Bug Night is a tiny open-source browser game where you work the night shift and fix bugs before they ship. Literal bugs: a Null Pointer that charges straight at you, a Race Condition that comes in pairs, a Memory Leak that never stops growing.

The twist is how the game grows. Every week the most-upvoted feature request becomes a **build-off**. Claude, GPT (Codex) and Gemini each build it on their own branch, under the same rules. You play all three versions in your browser and vote. The winner gets merged.

▶ **Play:** https://yunkailim.github.io/bug-night/ (works on phones too: drag anywhere to move)

[中文说明](README.zh-CN.md)

## How it works

1. **Request.** Open a [build-off request](../../issues/new?template=build-off.yml), or upvote one with 👍.
2. **Build.** The top request goes to three AIs at once, each on its own branch (`ai/claude/…`, `ai/gpt/…`, `ai/gemini/…`), with the same task text, the same tests and the same time budget. Rules: [docs/AI_BUILD_OFF.md](docs/AI_BUILD_OFF.md).
3. **Play.** Each version gets its own playable preview link.
4. **Vote.** React on the build-off pull requests. The most-liked version is merged into the game.

Humans are not just voters: **you can add your own bug to the game.** When your bug gets someone, the game-over screen says *"this bug was added by @you"*.

## Add your own bug in 10 minutes

One file, one import line, done. See [CONTRIBUTING.md](CONTRIBUTING.md).

```js
// content/enemies/stack-overflow.js
export default {
  id: 'stack-overflow',
  name: 'Stack Overflow',
  description: 'Calls itself until something gives.',
  author: 'your-github-name',
  hp: 3, speed: 60, radius: 11, damage: 1,
  cost: 2, minWave: 3, score: 30,
  color: '#ff9f1c', shape: 'square', behavior: 'chase',
};
```

## The bugs so far

| Bug | What it does | Added by |
| --- | --- | --- |
| Null Pointer | Points straight at you. Dereference it before it does. | @claude |
| Off-By-One | Hops at you and always lands one tile off. Mostly. | @claude |
| Heisenbug | Weaves around whenever you try to look at it. | @claude |
| Race Condition | Spawns in pairs. Fix one and the other wins the race. | @claude |
| Memory Leak | Slow, but it keeps growing until somebody frees it. | @claude |
| Infinite Loop | Circles you forever, a little closer every lap. | @claude |
| **Legacy Codebase** (boss, every 5th wave) | Huge, slow, and nobody dares to touch it. Every hit shakes more bugs loose. | @claude |

Version 0.1 was written by Claude so there is something to play. From the first build-off on, features come from all three AIs and from you.

## Run it locally

No build step and no dependencies. You need Node.js 22 or newer.

```sh
git clone https://github.com/YunkaiLim/bug-night.git
cd bug-night
npm start      # http://localhost:5173
npm test       # checks every content file
```

URL options: `?seed=123` replays the same waves, `?speed=4` fast-forwards, `?debug=1` shows fps and entity counts, `?wave=5` starts at a later wave (wave 5 is the first boss).

## Project layout

```
content/      enemies, patches (upgrades) and movement behaviors: start here
src/engine/   input, math, seeded random numbers
src/game/     simulation (world.js), waves, drawing (render.js)
test/         contribution checks, run by `npm test` and CI
docs/         build-off rules
```

## About the AI part

This project is developed in the open with AI coding agents, and the build-offs are filmed for a video series. Every AI-written change goes through the same tests and review as a human one. AI involvement is always labeled.

## License

[MIT](LICENSE). Contributions are accepted under the same license.
