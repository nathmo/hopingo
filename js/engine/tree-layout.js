// The map as a tree lying on its side: time goes from left to right.
//
// - A column is a step: a skill stands to the right of everything it needs.
//   Columns are grouped by school year (bands: 5H … 11H, gymnase, CMS, BA1 …).
// - A unit (a chapter) is a horizontal lane, placed as high as it fits:
//   units that do not overlap in time share the same height.
// - Only the hard requirements are drawn: an edge a → c is left out when
//   c already needs b and b needs a (transitive reduction). What blocks a
//   skill is what its exercises really use, nothing else.
//
// Pure data, no DOM: js/ui/screens/home.js draws it, tests check it.

import { UNITS, SKILLS, SKILL_BY_ID, YEARS } from '../content/skills.js';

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

let LAYOUT = null;
// → { nodes: {id: {col, row, unit, band}}, edges: [{from, to, cross}],
//     bands: [{year, col0, cols}], units: [{unit, col0, col1, y, rows}],
//     cols, rows }  (col and row are cells of the grid)
export function treeLayout() {
  if (LAYOUT) return LAYOUT;
  const ready = new Set(UNITS.filter((u) => u.ready).map((u) => u.id));
  const skills = SKILLS.filter((s) => ready.has(s.unit));
  const has = new Set(skills.map((s) => s.id));
  // 1. Bands: a skill is never in an earlier band than what it needs.
  const band = {};
  const depth = {};
  for (const s of skills) {
    const pre = hardPrereqs(s.id).filter((p) => has.has(p));
    band[s.id] = Math.max(bandOf(s.year), ...pre.map((p) => band[p]));
    // 2. The column inside the band: one step after the last thing needed there.
    depth[s.id] = Math.max(0, ...pre.filter((p) => band[p] === band[s.id]).map((p) => depth[p] + 1));
  }
  const bands = [];
  let col = 0;
  for (const y of YEARS) {
    const inBand = skills.filter((s) => band[s.id] === y.id);
    if (!inBand.length) continue;
    const cols = Math.max(...inBand.map((s) => depth[s.id])) + 1;
    bands.push({ year: y, col0: col, cols });
    col += cols;
  }
  const col0 = Object.fromEntries(bands.map((b) => [b.year.id, b.col0]));
  const nodes = {};
  for (const s of skills) nodes[s.id] = { col: col0[band[s.id]] + depth[s.id], unit: s.unit, band: band[s.id], row: 0 };
  // 3. Rows inside a unit: a skill stays on the row of what it continues
  // when that place is free, so a chain reads as one straight line.
  const units = [];
  for (const u of UNITS) {
    if (!ready.has(u.id)) continue;
    const own = skills.filter((s) => s.unit === u.id);
    if (!own.length) continue;
    const taken = new Set();
    let rows = 1;
    for (const s of own) {
      const n = nodes[s.id];
      const prev = hardPrereqs(s.id).find((p) => nodes[p]?.unit === u.id);
      const want = prev ? nodes[prev].row : 0;
      // The nearest free row, below first.
      let row = want;
      for (let k = 1; taken.has(`${n.col}:${row}`); k++) {
        const d = Math.ceil(k / 2) * (k % 2 ? 1 : -1);
        row = want + d < 0 ? want + k : want + d;
      }
      n.row = row;
      taken.add(`${n.col}:${row}`);
      rows = Math.max(rows, row + 1);
    }
    units.push({ unit: u, col0: Math.min(...own.map((s) => nodes[s.id].col)), col1: Math.max(...own.map((s) => nodes[s.id].col)), rows, y: 0, count: own.length });
  }
  // 4. Lanes: units in the order they start, each at the highest place
  // still free over its whole span (one free column kept on each side).
  const used = new Set();
  let rowsTotal = 0;
  for (const u of [...units].sort((a, b) => a.col0 - b.col0)) {
    const free = (y) => {
      for (let c = u.col0 - 1; c <= u.col1 + 1; c++) for (let r = y; r < y + u.rows; r++) if (used.has(`${c}:${r}`)) return false;
      return true;
    };
    let y = 0;
    while (!free(y)) y += 1;
    u.y = y;
    for (let c = u.col0; c <= u.col1; c++) for (let r = y; r < y + u.rows; r++) used.add(`${c}:${r}`);
    rowsTotal = Math.max(rowsTotal, y + u.rows);
  }
  for (const u of units) for (const s of skills) if (s.unit === u.unit.id) nodes[s.id].row += u.y;
  const edges = [];
  for (const s of skills) for (const p of hardPrereqs(s.id)) if (nodes[p]) edges.push({ from: p, to: s.id, cross: nodes[p].unit !== s.unit });
  LAYOUT = { nodes, edges, bands, units, cols: col, rows: rowsTotal };
  return LAYOUT;
}
