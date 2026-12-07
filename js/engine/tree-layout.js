// The school year bands, and the hard requirements of a skill: an edge
// a → c is left out when c already needs b and b needs a (transitive
// reduction). What blocks a skill is what its exercises really use.
// (The map itself: js/content/topics.js and js/engine/trail.js.)

import { SKILLS, SKILL_BY_ID, YEARS } from '../content/skills.js';

// The band of a year: the last school year at or before it.
export const bandOf = (year) => YEARS.reduce((b, y) => (y.id <= year ? y.id : b), YEARS[0].id);

// The prerequisites of a skill that no other prerequisite already implies.
let REDUCED = null;
export function hardPrereqs(id) {
  if (!REDUCED) {
    const anc = {};
    const ancestors = (x) => {
      if (anc[x]) return anc[x];
      const out = new Set();
      for (const p of SKILL_BY_ID[x].prereqs) { out.add(p); for (const q of ancestors(p)) out.add(q); }
      anc[x] = out;
      return out;
    };
    REDUCED = {};
    for (const s of SKILLS) REDUCED[s.id] = s.prereqs.filter((p) => !s.prereqs.some((q) => q !== p && ancestors(q).has(p)));
  }
  return REDUCED[id];
}
