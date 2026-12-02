// The conversion table (« tableau de conversion ») of lengths, areas and
// volumes: one column per unit, split in 1, 2 or 3 cells for lengths, areas
// and volumes. A number is written one digit per cell, its units digit in
// the last cell of its unit; the comma sits right after that cell. To
// convert, the comma moves to the last cell of the other unit, and empty
// cells on the way are filled with zeros.
//
// Cells are numbered from the left (largest unit) from 0. Volumes also have
// a row of capacities under the cells: 1 L = 1 dm³, so the litre is the last
// cell of dm³, the hL its first cell, the mL the last cell of cm³.

export const TABLES = {
  length: { sub: 1, units: ['km', 'hm', 'dam', 'm', 'dm', 'cm', 'mm'] },
  area: { sub: 2, units: ['km²', 'hm²', 'dam²', 'm²', 'dm²', 'cm²', 'mm²'] },
  volume: { sub: 3, units: ['m³', 'dm³', 'cm³', 'mm³'] },
};
// Capacities: the cell of each unit in the volume table.
export const LITRES = { kL: 2, hL: 3, daL: 4, L: 5, dL: 6, cL: 7, mL: 8 };
// Area names that are not in the header: 1 ha = 1 hm², 1 a = 1 dam².
export const AREA_ALIASES = { ha: 'hm²', a: 'dam²' };

export const cellCount = (kind) => TABLES[kind].units.length * TABLES[kind].sub;

// The cell holding the units digit of a unit.
export function unitCell(kind, unit) {
  const T = TABLES[kind];
  if (kind === 'volume' && unit in LITRES) return LITRES[unit];
  const u = kind === 'area' && AREA_ALIASES[unit] ? AREA_ALIASES[unit] : unit;
  const i = T.units.indexOf(u);
  if (i < 0) throw new Error(`unité ${unit} hors du tableau ${kind}`);
  return i * T.sub + T.sub - 1;
}

// The digits of a decimal written with a comma or a point: {int, frac}.
export function digitsOf(text) {
  const s = String(text).replace('.', ',').replace(/\s/g, '');
  const [int, frac = ''] = s.split(',');
  return { int: int.replace(/^0+(?=\d)/, ''), frac: frac.replace(/0+$/, '') };
}

// The table filled with a number of `unit`: an array of digits (or '') and
// the comma, the index of the cell it follows. null when it does not fit.
export function place(kind, unit, text) {
  const n = cellCount(kind);
  const cells = Array(n).fill('');
  const c = unitCell(kind, unit);
  const { int, frac } = digitsOf(text);
  const intDigits = int === '0' && frac ? '' : int;
  for (let k = 0; k < intDigits.length; k++) {
    const i = c - (intDigits.length - 1 - k);
    if (i < 0) return null;
    cells[i] = intDigits[k];
  }
  for (let k = 0; k < frac.length; k++) {
    const i = c + 1 + k;
    if (i >= n) return null;
    cells[i] = frac[k];
  }
  // A zero units digit is written (0,25 m: the 0 in the m column).
  if (!intDigits && cells[c] === '') cells[c] = '0';
  return { cells, comma: c };
}

// The number a table shows: digits read from the first to the last filled
// cell, empty cells inside read as 0, zeros added up to the comma.
// → text with a comma (« 0,045 », « 3400 »), or null when the table is empty
// or has no comma.
export function read(cells, comma) {
  if (comma == null) return null;
  const filled = cells.map((d, i) => (d !== '' ? i : -1)).filter((i) => i >= 0);
  if (!filled.length) return null;
  const first = Math.min(filled[0], comma);
  const last = Math.max(filled[filled.length - 1], comma);
  let int = '';
  let frac = '';
  for (let i = first; i <= last; i++) {
    const d = cells[i] === '' ? '0' : cells[i];
    if (i <= comma) int += d; else frac += d;
  }
  int = int.replace(/^0+(?=\d)/, '');
  frac = frac.replace(/0+$/, '');
  return frac ? `${int},${frac}` : int;
}

// The converted table: the same digits, the comma after the cell of `to`.
export function convert(kind, from, x, to) {
  const p = place(kind, from, x);
  if (!p) return null;
  const comma = unitCell(kind, to);
  return { cells: p.cells, comma, text: read(p.cells, comma) };
}

// A number as typed (comma) → Number.
export const toNumber = (text) => Number(String(text).replace(',', '.').replace(/\s/g, ''));
