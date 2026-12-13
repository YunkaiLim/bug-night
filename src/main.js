// Boot + game loop + screen flow: title -> play <-> choose (patch) -> over.
// URL options: ?seed=123 for a repeatable run, ?debug=1 for an fps / entity readout,
// ?speed=4 to fast-forward (1-8) for playtests, ?wave=5 to start at a later wave (the first boss).

import { createInput } from './engine/input.js';
import { mulberry32 } from './engine/math.js';
import { createWorld, startWave, updateEffects, updateWorld, waveCleared } from './game/world.js';
import { offerPatches } from './game/waves.js';
import { draw } from './game/render.js';
import { patches } from '../content/index.js';

const BEST_KEY = 'bug-night.best';
const canvas = document.getElementById('game');
const c = canvas.getContext('2d');
const input = createInput(canvas);
const params = new URLSearchParams(location.search);
const fixedSeed = params.has('seed') ? Number(params.get('seed')) >>> 0 : null;
const timeScale = Math.max(1, Math.min(8, Math.floor(Number(params.get('speed')) || 1)));
const firstWave = Math.max(1, Math.min(99, Math.floor(Number(params.get('wave')) || 1)));

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

const state = {
  mode: 'title',
  offer: [],
  best: readBest(),
  newBest: false,
  overTimer: 0,
  patchRng: null,
  ui: { cards: [] },
  debug: params.get('debug') === '1',
  fps: 0,
};
let world = null;
let W = 0;
let H = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (world) {
    world.width = W;
    world.height = H;
  }
}
resize();
window.addEventListener('resize', resize);

function newRun() {
  const seed = fixedSeed ?? (Math.random() * 2 ** 32) >>> 0;
  world = createWorld(W, H, seed);
  state.patchRng = mulberry32(seed ^ 0x9e3779b9);
  state.newBest = false;
  world.wave = firstWave - 1;
  startWave(world);
  state.mode = 'play';
}

function gameOver() {
  state.mode = 'over';
  state.overTimer = 0.8;
  state.newBest = world.score > state.best;
  if (state.newBest) {
    state.best = world.score;
    try {
      localStorage.setItem(BEST_KEY, String(state.best));
    } catch {
      /* private mode: keep the best score in memory only */
    }
  }
}

const startPressed = () => input.taps.length > 0 || input.pressed.has('Space') || input.pressed.has('Enter');

function chosenCard() {
  let index = ['Digit1', 'Digit2', 'Digit3'].findIndex((k) => input.pressed.has(k));
  for (const t of input.taps) {
    const hit = state.ui.cards.findIndex((r) => t.x >= r.x && t.x <= r.x + r.w && t.y >= r.y && t.y <= r.y + r.h);
    if (hit >= 0) index = hit;
  }
  return index >= 0 && index < state.offer.length ? state.offer[index] : null;
}

function step(dt) {
  switch (state.mode) {
    case 'title':
      if (startPressed()) newRun();
      break;
    case 'play':
      if (input.pressed.has('KeyP') || input.pressed.has('Escape')) {
        state.mode = 'paused';
        break;
      }
      updateWorld(world, input, dt);
      if (world.player.hp <= 0) {
        gameOver();
      } else if (waveCleared(world)) {
        state.offer = offerPatches(patches, world.owned, state.patchRng);
        if (state.offer.length > 0) state.mode = 'choose';
        else startWave(world);
      }
      break;
    case 'choose': {
      updateEffects(world, dt);
      const patch = chosenCard();
      if (patch) {
        patch.apply(world.player);
        world.owned[patch.id] = (world.owned[patch.id] ?? 0) + 1;
        state.mode = 'play';
        startWave(world);
      }
      break;
    }
    case 'paused':
      if (startPressed() || input.pressed.has('KeyP') || input.pressed.has('Escape')) state.mode = 'play';
      break;
    case 'over':
      updateEffects(world, dt);
      state.overTimer -= dt;
      if (state.overTimer <= 0 && startPressed()) newRun();
      break;
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.mode === 'play') state.mode = 'paused';
});

let last = performance.now();
let frames = 0;
let fpsClock = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  frames += 1;
  fpsClock += dt;
  if (fpsClock >= 0.5) {
    state.fps = Math.round(frames / fpsClock);
    frames = 0;
    fpsClock = 0;
  }
  step(dt);
  input.endFrame(); // one-shot keys and taps count once, even when fast-forwarding
  for (let i = 1; i < timeScale; i++) step(dt);
  draw(c, W, H, world, state, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Handy in the browser console, and for automated playtests.
window.bugNight = {
  state,
  get world() {
    return world;
  },
};
