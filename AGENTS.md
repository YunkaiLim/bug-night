# Instructions for AI coding agents

You are working on Bug Night, a small open-source browser game. Humans read this repo too, so keep everything readable.

## Ground rules

- **No build step, no dependencies.** Plain ES modules, Canvas 2D, Node's built-in test runner. Do not add packages, bundlers or frameworks.
- **Run `npm test` before you finish.** It must pass.
- **Play what you built.** `npm start` serves the game at http://localhost:5173. Use `?seed=1&speed=4&debug=1` for quick, repeatable runs. `window.bugNight` exposes `state` and `world` in the browser console.
- **Content is data.** Enemies live in `content/enemies/`, upgrades in `content/patches/`, movement in `content/behaviors.js`. Every content file must be registered in `content/index.js`.
- **Determinism.** Gameplay randomness goes through `ctx.rng` / `world.rng` (seeded). Never use `Math.random` in content or simulation code. Screen shake is the only exception.
- **Keep the simulation and the drawing apart.** `src/game/world.js` never touches the canvas; `src/game/render.js` never changes game state.
- **Phones matter.** Every screen must work at 375×812 with touch (drag to move, tap for menus).
- **Credit honestly.** New content gets `author` set to your agent name (`claude`, `gpt`, `gemini`) or the human who wrote it.

## Build-offs

If you were started for a build-off (see `docs/AI_BUILD_OFF.md`):

- Work only on your own branch `ai/<agent>/<issue>`. Never read, copy from or push to another agent's branch.
- Implement the frozen task text exactly. If something is ambiguous, pick the simplest reading and write down what you chose.
- Stay inside the time budget.
- Fill in the pull request template: your plan, the steps you took, the first thing that went wrong and how you fixed it. Be factual; this text is used in the video.

## Never

- Commit secrets, keys, tokens, personal data, or files from outside this repo.
- Change `LICENSE`, `CODE_OF_CONDUCT.md` or the build-off rules as part of a feature.
- Rewrite large parts of the codebase for a small feature.
