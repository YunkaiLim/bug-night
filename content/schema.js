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
  if (def.boss !== undefined) need(errors, def, 'boss', 'boolean');
  for (const hook of ['onSpawn', 'onHit', 'onDeath']) {
    if (def[hook] !== undefined && typeof def[hook] !== 'function') errors.push(`"${hook}" must be a function`);
  }
  return errors;
}

export function validatePatch(def) {
  const errors = common([], def);
  if (errors[0] === 'content file must export an object as default') return errors;
  if (typeof def.apply !== 'function') errors.push('"apply" must be a function (player) => void');
  if (def.maxStacks !== undefined && !(Number.isInteger(def.maxStacks) && def.maxStacks >= 1)) errors.push('"maxStacks" must be a whole number of at least 1');
  return errors;
}
