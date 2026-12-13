// Checks that content files are well formed. Used by the tests (npm test) and at runtime,
// where an invalid file is skipped with a console warning instead of crashing the game.

export const SHAPES = ['circle', 'triangle', 'square', 'diamond', 'hex'];

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const COLOR = /^#[0-9a-fA-F]{6}$/;

function need(errors, def, key, type) {
  if (typeof def[key] !== type) errors.push(`"${key}" must be a ${type}`);
}

function range(errors, def, key, lo, hi) {
  if (typeof def[key] === 'number' && (def[key] < lo || def[key] > hi || !Number.isFinite(def[key]))) {
    errors.push(`"${key}" must be between ${lo} and ${hi} (got ${def[key]})`);
  }
}

function common(errors, def) {
  if (!def || typeof def !== 'object') return ['content file must export an object as default'];
  need(errors, def, 'id', 'string');
  need(errors, def, 'name', 'string');
  need(errors, def, 'description', 'string');
  need(errors, def, 'author', 'string');
  if (typeof def.id === 'string' && !ID.test(def.id)) errors.push(`"id" must be kebab-case, like "null-pointer" (got "${def.id}")`);
  if (typeof def.description === 'string' && def.description.length > 90) errors.push('"description" must be 90 characters or fewer');
  return errors;
}

export function validateEnemy(def, behaviorNames) {
  const errors = common([], def);
  if (errors[0] === 'content file must export an object as default') return errors;
  for (const key of ['hp', 'speed', 'radius', 'damage', 'cost', 'minWave', 'score']) need(errors, def, key, 'number');
  need(errors, def, 'color', 'string');
  need(errors, def, 'shape', 'string');
  need(errors, def, 'behavior', 'string');
  range(errors, def, 'hp', 0.1, 100);
  range(errors, def, 'speed', 0, 400);
  range(errors, def, 'radius', 4, 60);
  range(errors, def, 'damage', 0, 5);
  range(errors, def, 'cost', 1, 20);
  range(errors, def, 'minWave', 1, 99);
  range(errors, def, 'score', 0, 1000);
  if (typeof def.minWave === 'number' && !Number.isInteger(def.minWave)) errors.push('"minWave" must be a whole number');
  if (typeof def.color === 'string' && !COLOR.test(def.color)) errors.push(`"color" must look like "#ff5d73" (got "${def.color}")`);
  if (typeof def.shape === 'string' && !SHAPES.includes(def.shape)) errors.push(`"shape" must be one of ${SHAPES.join(', ')}`);
  if (typeof def.behavior === 'string' && !behaviorNames.includes(def.behavior)) {
    errors.push(`"behavior" "${def.behavior}" does not exist; pick one of ${behaviorNames.join(', ')} or add it to content/behaviors.js`);
  }
  if (def.group !== undefined && !(Number.isInteger(def.group) && def.group >= 1 && def.group <= 5)) errors.push('"group" must be a whole number from 1 to 5');
  for (const hook of ['onSpawn', 'onDeath']) {
    if (def[hook] !== undefined && typeof def[hook] !== 'function') errors.push(`"${hook}" must be a function`);
  }
  if (def.boss !== undefined) validateBoss(errors, def.boss);
  return errors;
}

const isTextList = (list) => Array.isArray(list) && list.length > 0 && list.every((s) => typeof s === 'string');

// Optional `boss` field: turns an enemy into a boss for every 5th wave.
function validateBoss(errors, boss) {
  if (!boss || typeof boss !== 'object') {
    errors.push('"boss" must be an object like { title, sheds, shedEvery }');
    return;
  }
  if (typeof boss.title !== 'string' || boss.title.length === 0) errors.push('"boss.title" must be a string');
  if (boss.subtitle !== undefined && typeof boss.subtitle !== 'string') errors.push('"boss.subtitle" must be a string');
  if (!isTextList(boss.sheds)) errors.push('"boss.sheds" must be a list of enemy ids, like ["null-pointer"]');
  if (typeof boss.shedEvery !== 'number' || !(boss.shedEvery >= 0.02 && boss.shedEvery <= 0.5)) {
    errors.push(`"boss.shedEvery" must be between 0.02 and 0.5 (got ${boss.shedEvery})`);
  }
  if (boss.quips !== undefined && !isTextList(boss.quips)) errors.push('"boss.quips" must be a list of strings');
}

export function validatePatch(def) {
  const errors = common([], def);
  if (errors[0] === 'content file must export an object as default') return errors;
  if (typeof def.apply !== 'function') errors.push('"apply" must be a function (player) => void');
  if (def.maxStacks !== undefined && !(Number.isInteger(def.maxStacks) && def.maxStacks >= 1)) errors.push('"maxStacks" must be a whole number of at least 1');
  return errors;
}
