// Physics (docs/plan-physique.md): units, skills and generators, added to the
// school ones by js/content/skills.js and js/content/generators.js.
import { GEN as OUTILS } from './outils.js';
import { GEN as ENERGIE } from './energie.js';
import { GEN as INCERTITUDES } from './incertitudes.js';
import { GEN as RECETTE } from './recette.js';
import { GEN as HOMEWORK } from './homework.js';

export { PHYS_UNITS, PHYS_SKILLS } from './skills.js';
// HOMEWORK last: it adds items to some skills of the other files.
export const PHYS_GEN = { ...OUTILS, ...ENERGIE, ...INCERTITUDES, ...RECETTE, ...HOMEWORK };
