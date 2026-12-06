// Python chapter: unit, skills and generators (added to the others by
// js/content/skills.js and js/content/generators.js).

import { POOLS as BASICS } from './basics.js';
import { POOLS as FLOW } from './flow.js';
import { POOLS as TERMINAL } from './terminal.js';

export { PY_UNIT, PY_SKILLS } from './skills.js';

export const PY_POOLS = { ...BASICS, ...FLOW, ...TERMINAL };

// One generator per skill: a template of the asked level (or the nearest
// lower one, then the nearest higher one).
const levelOf = (pool, level) => {
  for (let l = level; l >= 1; l--) if (pool[l]?.length) return l;
  for (let l = level + 1; l <= 5; l++) if (pool[l]?.length) return l;
  throw new Error('pool vide');
};

export const PY_GEN = Object.fromEntries(Object.entries(PY_POOLS).map(([skill, pool]) => [skill, (level, rng) => {
  const l = levelOf(pool, level);
  const list = pool[l];
  return list[rng.int(0, list.length - 1)](skill, l, rng);
}]));
