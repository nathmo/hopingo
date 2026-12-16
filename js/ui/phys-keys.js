// The keypad of a physics question with a written solution
// (js/physics/written.js): numbers, the letters of the problem, units in
// brackets, and a full keyboard (a–z, A–Z, Greek) for a student without a
// physical keyboard. Physics symbols are one key each (E_p drawn as E with
// p below, registerChunks).

import { registerChunks } from './keypad.js';
import { QUANTITIES, symHtml } from '../physics/quantities.js';
import { COMMON_SYMBOLS } from '../physics/written.js';

const chunked = new Set();
function registerSymbols(symbols) {
  const map = {};
  for (const s of symbols) if (s.length > 1 && !chunked.has(s)) { map[s] = symHtml(s); chunked.add(s); }
  registerChunks(map);
}
registerSymbols(Object.keys(QUANTITIES));

// Units students write in a line, most used first.
export const UNIT_KEYS = ['[]', 'J', 'kJ', 'kg', 'g', 'm', 'km', 'cm', 's', 'min', 'h', 'N', 'N/kg', 'm/s', 'km/h', 'W', 'kW', 'Wh', 'kWh', 'K', '°C', 'V', 'A', 'L', 'frac', '^', '×', 'left', 'right', 'back'];
const AZ = [...'azertyuiopqsdfghjklmwxcvbn'];
export const GREEK = ['Δ', 'η', 'ρ', 'μ', 'λ', 'θ', 'ω', 'α', 'β', 'γ', 'δ', 'ε', 'σ', 'τ', 'φ', 'π', 'Ω', 'ℓ', 'back'];

// The symbols of the item's formulas, as keys.
function symbolsOf(item) {
  if (item.checker === 'physiso') return item.symbols || [];
  if (!item.phys) return COMMON_SYMBOLS;
  const out = [];
  for (const f of [].concat(item.phys.formulas)) for (const m of String(f).matchAll(/Δ?[A-Za-zηρμλθωσφΩα-ωℓ](?:_[A-Za-z0-9]+)?/gu)) if (!out.includes(m[0])) out.push(m[0]);
  return out;
}

export function physTabs(item) {
  const syms = symbolsOf(item);
  registerSymbols(syms);
  const num = [...(Array.isArray(item.keys) ? item.keys : []), '=', '≈'];
  const letters = [...syms, '=', '[]', 'frac', '(', ')', '^', '√', '×', 'left', 'right', 'back'];
  // Units in base units: the units first, with « = » to chain them.
  if (item.checker === 'physunit') {
    return [
      { id: 'physunits', keys: [...UNIT_KEYS.filter((k) => k !== '[]'), '=', 'mol'] },
      { id: 'physnum', keys: num },
      { id: 'az', keys: [...AZ, ' ', '_', 'back'] },
      { id: 'AZ', keys: [...AZ.map((c) => c.toUpperCase()), ' ', '_', 'back'] },
    ];
  }
  // Isolating a letter: the letters first.
  if (item.checker === 'physiso') {
    return [
      { id: 'physsym', label: syms.slice(0, 3).map((s) => s.replace(/_(.+)/, '$1')).join(' '), keys: [...syms, '=', 'frac', '(', ')', '^', '√', '×', '+', '-', '1', '2', 'left', 'right', 'back'] },
      { id: 'az', keys: [...AZ, ' ', '_', 'back'] },
      { id: 'AZ', keys: [...AZ.map((c) => c.toUpperCase()), ' ', '_', 'back'] },
      { id: 'grec', keys: GREEK },
    ];
  }
  return [
    { id: 'physnum', keys: num },
    { id: 'physsym', label: syms.slice(0, 3).map((s) => s.replace(/_(.+)/, '$1')).join(' '), keys: letters },
    { id: 'physunits', keys: UNIT_KEYS },
    { id: 'az', keys: [...AZ, ' ', '_', 'back'] },
    { id: 'AZ', keys: [...AZ.map((c) => c.toUpperCase()), ' ', '_', 'back'] },
    { id: 'grec', keys: GREEK },
  ];
}
