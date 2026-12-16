// A written physics solution, line by line, above a typed answer (the
// « + Ajouter une étape » of js/ui/draft.js). For a question such as
// « Un sac de ciment gagne 4,2 kJ d'énergie potentielle quand on le monte de
// 12 m. Quelle est sa masse ? » the student writes, in six steps:
//
//   1 formule      E = m g h                        letters, a true relation
//   2 isoler       E/(g h) = m                      the unknown alone, letters only
//   3 unités       [J]/([m/s^2]·[m]) = [kg·m^2/s^2]/([m/s^2]·[m]) = kg
//                                                   every side the same unit,
//                                                   the last one the unit of m
//   4 estimation   4000/(10 · 10) ≈ 40              1 or 2 significant figures,
//                                                   within a factor 3
//   5 nombres      4200 [J]/(10 [m/s^2] · 12 [m])   the data in, with their units;
//                                                   the app computes it, but only
//                                                   once an estimate was written
//   6 résultat     m = 35 kg                        (or the answer field)
//
// Also a data line « E = 4,2 kJ = 4200 J » at any time. A letter E stands for
// E_p when the problem has a single E (aliases).
//
// The item carries `phys = {find, unit, formulas, data, iso}`: the unknown,
// the unit of the answer field, the formulas (sources), the data in SI
// ({symbol: value}), the isolated formula (for hints). Pure functions and a
// small state object; messages through t().

import { t } from '../i18n.js';
import { parse, tryParse, evaluate, dimension, symbolsIn, numbersIn, isolated, toHtml } from './expr.js';
import { formula, situations, holds, solveAll } from './relations.js';
import { parseUnit, dimEq, formatDim } from './units.js';
import { dimsOf, quantityOf, symText } from './quantities.js';
import { readNumber, checkPhys } from './checker.js';

export const STEPS = ['formule', 'isoler', 'unites', 'estimation', 'nombres', 'resultat'];
export const STEP_NAME = {
  formule: 'Formule', isoler: 'Isoler', unites: 'Unités', estimation: 'Estimation', nombres: 'Nombres', resultat: 'Résultat', donnees: 'Données', inter: 'Calcul intermédiaire', calcul: 'Calcul',
};

// The letters a student may use on a question without formulas (loose mode).
export const COMMON_SYMBOLS = ['E', 'E_p', 'E_c', 'E_u', 'E_f', 'P', 'P_u', 'P_f', 'F', 'd', 'h', 'v', 'm', 'g', 't', 'c', 'ΔT', 'T', 'U', 'I', 'Q', 'L_f', 'ρ', 'V', 'η'];
// What each step asks, said to the student (guided mode).
export const STEP_ASK = {
  formule: 'Écris la formule qui relie ce qu\'on cherche à ce qu\'on connaît.',
  isoler: 'Isole l\'inconnue : seule d\'un côté du « = », avec des lettres seulement.',
  unites: 'Remplace chaque lettre par son unité entre crochets, [J], [m], puis simplifie jusqu\'à l\'unité de l\'inconnue.',
  estimation: 'Arrondis chaque nombre à 1 chiffre et calcule de tête : écris « ≈ » avant ton estimation.',
  nombres: 'Remplace les lettres par les valeurs de l\'énoncé, en unités SI, avec leurs unités entre crochets.',
  resultat: 'Écris le résultat arrondi, avec son unité, dans le champ.',
};

// The mode of an item: guided (steps in order, named, hints), named (a
// checklist in any order), free (lines checked and labelled only).
export const modeOf = (item) => (!item.phys && item.checker !== 'physiso' && item.checker !== 'physunit' ? 'free' : null) || item.phys?.mode || (item.level <= 2 ? 'guide' : item.level === 3 ? 'named' : 'free');

const close = (a, b, rel = 1e-6) => Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b), 1e-300);
// « 180 000 J »: thousands may be separated by spaces (also thin ones).
const tidy = (s) => String(s).replace(/−/g, '-').replace(/\bKg\b/g, 'kg').replace(/[*·]/g, '×').replace(/(\d)[ \u00a0\u202f](?=\d{3}(?!\d))/g, '$1').trim();

// ---------- the problem ----------

// What the judge needs, computed once per item.
export function physProblem(item) {
  // A unit to write in base units: lines of units.
  if (item.checker === 'physunit') return unitProblem(item);
  // A letter to isolate: lines of letters, each one still true.
  if (item.checker === 'physiso') {
    const v = item.variable;
    const p = { find: v, formulas: [`${v} = ${item.target}`], data: {}, iso: `${v} = ${item.target}`, unit: null, steps: ['formule', 'isoler'], isoOnly: true, symbolsList: item.symbols };
    return calcProblem(item, p);
  }
  // No formulas yet (loose mode): lines are checked only when they reach the
  // answer; the others stay as draft.
  if (!item.phys) return looseProblem(item);
  return calcProblem(item, { ...item.phys, formulas: [].concat(item.phys.formulas) });
}

function calcProblem(item, p) {
  const symbols = [...new Set([...(p.symbolsList || []), ...p.formulas.flatMap((f) => [...symbolsIn(parse(f, symbolsOfSrc(f)))])])];
  // A letter for a symbol with a subscript (E for E_p, Ep for E_p).
  const alias = {};
  for (const s of symbols) {
    if (!s.includes('_')) continue;
    const base = s.split('_')[0];
    if (!symbols.includes(base) && symbols.filter((x) => x.split('_')[0] === base).length === 1) alias[base] = s;
    alias[s.replace('_', '')] = s;
  }
  // The ends of a range: m_max, m_min stand for m.
  for (const s of symbols) for (const e of ['max', 'min']) if (!symbols.includes(`${s}_${e}`)) alias[`${s}_${e}`] = s;
  const all = [...symbols, ...Object.keys(alias)];
  const formulas = p.formulas.map((f) => formula(f, symbols));
  let seed = 7;
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // Isolating a letter: every other letter counts as known.
  const given = p.isoOnly ? symbols.filter((x) => x !== p.find) : Object.keys(p.data);
  const sits = goodSituations(formulas, symbols, given, rng).map((env) => withAliases(env, alias));
  const dims = withAliases(dimsOf(symbols), alias);
  const unit = unitOr1(p.unit);
  const findDim = dims[p.find] ?? (p.unit ? unit.d : null);
  // The answer in SI.
  const valueSI = item.value * unit.f;
  const allowed = new Set([1, ...p.formulas.flatMap((f) => numbersIn(parse(f, symbols)))]);
  // Every value of the problem in SI, the unknown and the intermediate ones
  // (E in « E = P₁ t₁, then t₂ = E/P₂ »).
  let values = {};
  try { values = solveAll(formulas, { ...p.data }); } catch { /* not solvable */ }
  const intermediates = symbols.filter((x) => !given.includes(x) && x !== p.find && Number.isFinite(values[x]));
  return { ...p, item, traps: item.physTraps || [], unitShown: item.suffix || p.unit, symbols, alias, all, formulas, sits, dims, unit, findDim, valueSI, allowed, given, values, intermediates };
}

// Random situations where every formula holds, to test the student's
// relations. From the data (with any symbol never fixed, like m in
// m g h = 1/2 m v^2), else from the inputs of the formulas (m_1, T_1, m_2,
// T_2 rather than solving the mixture for m_2).
function goodSituations(formulas, symbols, given, rng) {
  const lhs = new Set(formulas.map((f) => f.node.sides?.[0]).filter((n) => n?.t === 'sym').map((n) => n.s));
  const starts = [given.filter((x) => symbols.includes(x)), symbols.filter((x) => !lhs.has(x))];
  for (const base of starts) {
    const start = [...base];
    // Symbols the formulas never reach from the start: random too.
    for (let k = 0; k < symbols.length; k++) {
      let env = {};
      try { env = solveAll(formulas, Object.fromEntries(start.map((x, i) => [x, 1.3 + 0.37 * i]))); } catch { break; }
      const miss = symbols.find((x) => !Number.isFinite(env[x]));
      if (!miss) break;
      start.push(miss);
    }
    let sits;
    try { sits = situations(formulas, start, rng, 5); } catch { continue; }
    const ok = sits.every((env) => symbols.every((x) => Number.isFinite(env[x]))) && formulas.every((f) => holds(f.node, sits));
    if (ok) return sits;
  }
  try { return situations(formulas, given.filter((x) => symbols.includes(x)), rng, 5); } catch { return []; }
}

const NO_UNIT = { f: 1, d: [0, 0, 0, 0, 0, 0, 0] };
// The unit of an answer; none (or one this app cannot read, like CHF) is a
// plain number.
function unitOr1(u) {
  if (!u || u === '1') return NO_UNIT;
  try { return parseU(u); } catch { return NO_UNIT; }
}

// Base units, from the unit asked: « W = J/s = N·m/s = kg·m²/s³ ».
function unitProblem(item) {
  const unit = parseU(item.unit);
  return {
    unitChain: true, item, find: null, formulas: [], data: {}, unit, findDim: unit.d, unitShown: '', symbols: [], alias: {}, all: [], sits: [], dims: {},
    valueSI: null, allowed: new Set(), given: [], values: {}, intermediates: [], steps: ['unites', 'resultat'], traps: [],
  };
}

function looseProblem(item) {
  const unit = unitOr1(item.physUnit);
  const symbols = COMMON_SYMBOLS;
  const alias = { Ep: 'E_p', Ec: 'E_c', Eu: 'E_u', Ef: 'E_f', Pu: 'P_u', Pf: 'P_f', Lf: 'L_f' };
  return {
    loose: true, find: null, formulas: [], data: {}, unit, unitShown: item.suffix || item.physUnit, item, traps: item.physTraps || [],
    symbols, alias, all: [...symbols, ...Object.keys(alias)], sits: [], dims: withAliases(dimsOf(symbols), alias), findDim: unit.d,
    valueSI: (item.checker === 'phys' ? item.value : plainValue(item)) * unit.f, allowed: new Set([1]), given: [], values: {}, intermediates: [],
  };
}

// A question with a number answer in a unit: it can be written in lines.
export function canWrite(item) {
  if (item.type !== 'answer') return false;
  if (item.checker === 'physiso') return !!item.variable && !!item.target;
  if (item.checker === 'physunit') { try { parseU(item.unit); return true; } catch { return false; } }
  if (item.checker === 'phys') return Number.isFinite(item.value);
  // A plain number in physics (how many significant figures…).
  return !item.checker && /^(ph|rg)-/.test(item.skill || '') && Number.isFinite(plainValue(item));
}
const plainValue = (item) => Number(String(item.expected ?? '').replace(',', '.'));

// Is this text the answer of a loose question?
function isAnswer(pb, text) {
  if (pb.item.checker === 'phys') return checkPhys({ ...pb.item, physTraps: pb.traps }, text).kind === 'done';
  const n = readNumber(text);
  return !!n && n.v === plainValue(pb.item);
}

// The letters of a formula source, for parsing it alone.
function symbolsOfSrc(src) {
  const out = [];
  const re = /Δ?[A-Za-zΔηρμλθωσφΩα-ωℓ](?:_[A-Za-z0-9]+)?/gu;
  for (const m of String(src).matchAll(re)) out.push(m[0]);
  return [...new Set(out)];
}

function withAliases(env, alias) {
  const out = { ...env };
  for (const [a, s] of Object.entries(alias)) if (s in env) out[a] = env[s];
  return out;
}
const canon = (pb, s) => pb.alias[s] || s;

// ---------- reading quantities: numbers with [units] ----------

// A side of numbers where [unit] factors carry units: « 4200 [J]/(10 [m/s^2]
// · 12 [m]) » → {v (SI), d (dimension, or null when no unit is written),
// node, units: n}. Throws on what it cannot read.
export function readQuantity(text) {
  // « 60 Wh »: a number and a unit, without brackets.
  if (!String(text).includes('[')) {
    const r = readValueUnit(text);
    if (r?.u) return { v: r.n.v * r.u.f, d: r.u.d, node: parse(String(r.n.v), []), units: 1 };
  }
  const units = [];
  // A number and its unit are one quantity: « …/25 [W] » divides by 25 W.
  const src = tidy(text).replace(/(\d[\d.,]*(?:\s?×\s?10\^\(?-?\d+\)?)?)?\s*\[([^\]]*)\]/g, (_, n, u) => {
    units.push(unitOrThrow(u));
    const k = `Ʉ_${units.length - 1}`;
    return n ? ` (${n} ${k}) ` : ` ${k} `;
  });
  const names = units.map((_, i) => `Ʉ_${i}`);
  const node = parse(src, names);
  const env = Object.fromEntries(units.map((u, i) => [names[i], u.f]));
  const dims = Object.fromEntries(units.map((u, i) => [names[i], u.d]));
  if ([...symbolsIn(node)].some((s) => !names.includes(s))) throw new Error('letters');
  return { v: evaluate(node, env), d: units.length ? dimension(node, dims) : null, node, units: units.length };
}

// Units, with « % » (a rate, η) as a hundredth.
export function parseU(u) {
  if (String(u).trim() === '%') return { f: 0.01, d: [0, 0, 0, 0, 0, 0, 0] };
  return parseUnit(u);
}

function unitOrThrow(u) {
  if (String(u).trim() === '%') return parseU('%');
  const s = tidy(u).replace(/\[/g, '(').replace(/\]/g, ')');
  // One word (mA, kJ, ms): a prefix first. Several (m/s^2·kg): no prefix
  // first, so that « m·s » stays metres times seconds.
  const order = /^[\p{L}°]+$/u.test(s.trim()) ? [{}, { prefixes: false }] : [{ prefixes: false }, {}];
  try { return parseUnit(s, order[0]); } catch { return parseUnit(s, order[1]); }
}

// « 35 kg », « 35 [kg] », « 1,8·10^5 J », « 35 » → {n: readNumber, u} or null.
export function readValueUnit(text) {
  // « 180 000 J »: thousands may be separated by spaces.
  const s = tidy(text).replace(/\s+/g, ' ');
  const m = s.match(/^(-?\d[\d.,]*(?:\s?×\s?10\^\(?-?\d+\)?)?)\s*(.*)$/);
  if (!m) return null;
  const n = readNumber(m[1]);
  if (!n) return null;
  const rest = m[2].replace(/^\[(.*)\]$/, '$1').trim();
  if (!rest) return { n, u: null };
  if (/[0-9]/.test(rest.replace(/\^-?\d+/g, '').replace(/[²³]/g, ''))) return null;
  try { return { n, u: unitOrThrow(rest) }; } catch { return null; }
}

// Significant figures of the numbers of a node (powers of ten aside).
function maxSig(node) {
  let max = 0;
  const exps = new Set();
  const walk = (n) => {
    if (!n) return;
    if (n.t === 'pow') { exps.add(n.b); if (n.a.t === 'num' && n.a.v === 10) exps.add(n.a); }
    if (n.t === 'num' && !exps.has(n)) {
      const s = String(n.s ?? n.v).replace(/[.,]/, '').replace(/^0+/, '').replace(/0+$/, '');
      max = Math.max(max, s.length || 1);
    }
    walk(n.a); walk(n.b); if (n.sides) n.sides.forEach(walk);
  };
  walk(node);
  return max;
}

// ---------- one line ----------

// The kind of a line, before judging it.
export function kindOf(pb, text) {
  const s = tidy(text);
  if (/≈/.test(s)) return 'estimation';
  const sides = s.split('=').map((x) => x.trim());
  const lone = (x) => pb.all.includes(x);
  if (sides.length >= 2 && lone(sides[0]) && sides.slice(1).every((x) => readValueUnit(x))) {
    return canon(pb, sides[0]) === pb.find ? 'resultat' : 'donnees';
  }
  if (sides.length === 1 && readValueUnit(s) && readValueUnit(s).u) return 'resultat';
  if (s.includes('[')) {
    const outside = s.replace(/\[[^\]]*\]/g, '').replace(/^\s*[\p{L}_]+\s*=/u, '');
    return /\d/.test(outside.replace(/\^-?\d+/g, '')) ? 'nombres' : 'unites';
  }
  // « m = 4200/(10 · 12) »: the unknown, then numbers only.
  if (sides.length >= 2 && lone(sides[0]) && !/[\p{L}]/u.test(sides.slice(1).join('').replace(/π/g, ''))) return 'chiffres';
  if (/[\p{L}]/u.test(s.replace(/π/g, ''))) {
    const node = tryParse(s, pb.all);
    if (node) return 'lettres';
    // Units written without brackets: « J/(N/kg·m) = kg ».
    if (sides.every((x) => { try { unitOrThrow(x); return true; } catch { return false; } })) return 'unites';
    return 'parse';
  }
  return 'chiffres';
}

// A line of units for « write 1 W in base units »: every side the unit
// asked; a last side in base units only is the answer.
const BASE = new Set(['kg', 'm', 's', 'K', 'A', 'mol', 'cd']);
function judgeUnitChain(pb, state, s) {
  const sides = s.split('=').map((x) => x.trim()).filter(Boolean);
  let us;
  // « 1 W = 1 J/s »: the 1 in front is allowed.
  try { us = sides.map((x) => unitOrThrow(x.replace(/^1\s*(?=\p{L})/u, ''))); } catch {
    return { kind: 'parse', message: t('Écris des unités, reliées par « = » : W = J/s = N·m/s.') };
  }
  const bad = us.findIndex((u) => !dimEq(u.d, pb.findDim));
  if (bad >= 0) {
    return { kind: 'wrong', step: 'unites', message: bad === 0 ? t('Ce n\'est pas la même grandeur que l\'unité demandée : ce côté vaut {a}.', { a: formatDim(us[0].d) }) : t('« {x} » n\'est pas égal à ce qui précède : il vaut {a}.', { x: sides[bad], a: formatDim(us[bad].d) }) };
  }
  const last = sides[sides.length - 1];
  const names = last.match(/[\p{L}Ω°]+/gu) || [];
  const base = names.every((n) => BASE.has(n));
  if (base && sides.length === 1) { state.answer = last; return { kind: 'ok', step: 'resultat', answer: last }; }
  if (base) { state.answer = last; return { kind: 'ok', step: 'unites', also: 'resultat', note: t('Tout en unités de base : c\'est ta réponse. ✓') }; }
  return { kind: 'ok', step: 'unites', note: t('Juste. Continue jusqu\'à n\'avoir que kg, m, s, K, A.') };
}

// Judges one line. state: what was done so far ({done: Set, iso, estimate,
// computed}). → {kind: ok|wrong|parse, step, rule?, message?, note?, display?}
export function judgePhysLine(pb, state, text) {
  if (pb.unitChain) return judgeUnitChain(pb, state, tidy(text));
  const kind = kindOf(pb, text);
  const s = tidy(text);
  if (pb.loose) return judgeLoose(pb, state, s, kind);
  if (pb.isoOnly && kind !== 'lettres') return { kind: 'parse', message: t('Ici, on travaille seulement avec des lettres : écris une égalité entre lettres.') };
  switch (kind) {
    case 'lettres': return judgeLetters(pb, state, s);
    case 'unites': return judgeUnits(pb, state, s);
    case 'nombres': return judgeNumbers(pb, state, s);
    case 'chiffres': return judgeDigits(pb, state, s);
    case 'estimation': return judgeEstimate(pb, state, s);
    case 'resultat': return judgeResult(pb, state, s);
    case 'donnees': return judgeData(pb, state, s);
    default: {
      const unknown = s.match(/[\p{L}_]+/gu)?.find((w) => !pb.all.includes(w));
      return { kind: 'parse', message: unknown ? t('Je ne connais pas « {w} » ici. Les lettres du problème : {list}. Les unités vont entre crochets : [kg].', { w: unknown, list: pb.symbols.map(symText).join(', ') }) : t('Je n\'arrive pas à lire cette ligne.') };
    }
  }
}

// Without formulas: a line that reaches the answer is checked (numbers,
// estimate, result); any other line is kept as draft, unchecked.
function judgeLoose(pb, state, s, kind) {
  const draft = { kind: 'draft' };
  // A single number (« ≈ 500 », « x = 465 »): the answer itself.
  const lone = s.split(/[=≈]/).map((x) => x.trim()).filter(Boolean).filter((x) => !pb.all.includes(x));
  if (lone.length === 1 && readNumber(lone[0]) && isAnswer(pb, lone[0])) {
    state.answer = lone[0];
    return { kind: 'ok', step: 'resultat', answer: lone[0] };
  }
  let v = null;
  if (kind === 'estimation') v = judgeEstimate(pb, state, s);
  else if (kind === 'nombres') v = judgeNumbers(pb, state, s);
  else if (kind === 'chiffres') v = judgeDigits(pb, state, s);
  else if (kind === 'resultat' || kind === 'donnees') {
    const a = toAnswerText(pb, s);
    if (a.text && isAnswer(pb, a.text)) { state.answer = a.text; return { kind: 'ok', step: 'resultat', answer: a.text }; }
  }
  if (v && v.kind === 'ok') return v;
  // « 3,892 − 3,784 = 0,108 »: a calculation is true or false, whatever it
  // is for.
  if (kind === 'nombres' || kind === 'chiffres' || kind === 'parse' || kind === 'donnees') return arithmetic(s) || draft;
  return draft;
}

// A line of numbers with « = »: are all its sides equal? The last side may
// be rounded (to its last digit).
function arithmetic(s) {
  const sides = s.split('=').map((x) => x.trim()).filter(Boolean);
  if (sides.length < 2) return null;
  let qs;
  try { qs = sides.map(readQuantity); } catch { return null; }
  for (let i = 1; i < qs.length; i++) {
    if (qs[i].d && qs[0].d && !dimEq(qs[i].d, qs[0].d)) return { kind: 'wrong', step: 'calcul', message: t('Les deux côtés du « = » n\'ont pas la même unité.') };
    // Rounded to its last written digit: « 216 000 » to the unit, « 0,108 »
    // to the thousandth, « 2,2×10^5 » to its last digit.
    const r = readValueUnit(sides[i]);
    let tol = 1e-9;
    if (r) {
      const plain = tidy(sides[i]).match(/^-?\d+(?:,(\d+))?/);
      const ulp = /×\s?10\^/.test(sides[i]) || !plain ? r.n.ulp : 10 ** -(plain[1]?.length || 0);
      tol = Math.max(1e-9, (ulp / 2) * (r.u ? r.u.f : 1) / Math.abs(qs[i].v || 1));
    }
    if (!close(qs[i].v, qs[0].v, tol * 1.0001)) return { kind: 'wrong', step: 'calcul', message: t('Ce calcul est faux : les deux côtés du « = » n\'ont pas la même valeur.') };
  }
  return { kind: 'ok', step: 'calcul', note: t('Calcul juste.') };
}

function judgeLetters(pb, state, s) {
  const node = tryParse(s, pb.all);
  if (node.t !== 'eq') return { kind: 'parse', message: t('Écris une égalité, avec « = ».') };
  if (numbersIn(node).some((x) => !pb.allowed.has(x))) {
    return { kind: 'parse', rule: 'ph_numbers_in_algebra', message: t('Garde les lettres jusqu\'à l\'étape « Nombres » : remplace toutes les lettres d\'un coup, plus tard.') };
  }
  const iso = isolated(node);
  const isoFind = iso && canon(pb, iso.sym) === pb.find ? iso : null;
  if (!holds(node, pb.sits)) {
    // « E/gh »: the bar takes g only. With brackets, would it be right?
    const grouped = s.replace(/\/([\p{L}_]{2,})/gu, '/($1)');
    const g = grouped !== s ? tryParse(grouped, pb.all) : null;
    if (g && holds(g, pb.sits)) return { kind: 'parse', message: t('La barre de fraction ne prend que la lettre juste après elle : mets le dénominateur entre parenthèses, {s}.', { s: grouped.replace(/×/g, '·') }) };
    return { kind: 'wrong', step: isoFind ? 'isoler' : 'formule', rule: isoFind ? trapOf(pb, isoFind.expr) : null, message: isoFind ? t('Cette égalité n\'est pas vraie : une opération n\'a pas été faite des deux côtés.') : t('Cette formule n\'est pas juste pour ce problème.') };
  }
  if (isoFind) {
    const left = [...symbolsIn(isoFind.expr)].map((x) => canon(pb, x)).filter((x) => !pb.given.includes(x) && !pb.intermediates.includes(x));
    if (!left.length) {
      state.iso = isoFind.expr;
      if (pb.isoOnly) state.answer = s;
      // The formula itself already isolated (E_p = m g h): both steps.
      return { kind: 'ok', step: 'isoler', also: state.done.has('formule') ? null : 'formule', note: state.done.has('formule') ? t('L\'inconnue est isolée.') : t('Formule écrite, et l\'inconnue est déjà isolée.') };
    }
    return { kind: 'ok', step: 'formule', note: t('C\'est juste, mais {s} n\'est pas donnée : il faut encore la remplacer.', { s: left.map(symText).join(', ') }) };
  }
  return { kind: 'ok', step: 'formule' };
}

// A wrong isolation: which trap, from its ratio to the right answer.
function trapOf(pb, expr) {
  try {
    const r = pb.sits.map((env) => evaluate(expr, env) / env[pb.find]);
    const same = (x) => r.every((y) => close(y, x, 1e-6));
    if (pb.sits.every((env) => close(evaluate(expr, env) * env[pb.find], 1))) return 'ph_iso_flip';
    if (pb.sits.every((env) => close(evaluate(expr, env), env[pb.find] ** 2))) return 'ph_forget_sqrt';
    if ((same(2) || same(0.5)) && pb.formulas.some((f) => f.src.includes('1/2'))) return 'ph_ec_forget_half';
  } catch { /* no trap */ }
  return null;
}

function judgeUnits(pb, state, s) {
  let dims;
  try { dims = s.split('=').map((x) => unitOrThrow(x).d); } catch {
    return { kind: 'parse', message: t('Je n\'arrive pas à lire ces unités. Écris-les entre crochets : [J]/([N/kg]·[m]).') };
  }
  const first = dims[0];
  for (let i = 1; i < dims.length; i++) {
    if (!dimEq(dims[i], first)) return { kind: 'wrong', step: 'unites', message: t('Les deux côtés du « = » n\'ont pas la même unité : {a} et {b}.', { a: formatDim(dims[i - 1]), b: formatDim(dims[i]) }) };
  }
  // The units of the student's own expression, when it was isolated.
  if (state.iso) {
    let d = null;
    try { d = dimension(state.iso, pb.dims); } catch { /* not computable */ }
    if (d && !dimEq(d, first)) return { kind: 'wrong', step: 'unites', message: t('Ce ne sont pas les unités de ton expression : remplace chacune de ses lettres par son unité.') };
  }
  const want = pb.findDim;
  if (!dimEq(dims[dims.length - 1], want)) {
    if (dimEq(first, want)) return { kind: 'ok', step: 'unites', partial: true, note: t('Juste. Simplifie jusqu\'à trouver des {u}.', { u: formatDim(want) }) };
    return { kind: 'wrong', step: 'unites', rule: 'ph_units_lie', message: t('Cela ne donne pas des {u}, l\'unité de {s} : l\'algèbre est fausse quelque part.', { u: formatDim(want), s: symText(pb.find) }) };
  }
  if (dims.length < 2) return { kind: 'ok', step: 'unites', partial: true, note: t('Écris d\'où viennent ces unités : les unités de ton expression, puis « = », puis la simplification.') };
  return { kind: 'ok', step: 'unites', note: t('Les unités collent : on trouve bien des {u}. ✓', { u: formatDim(want) }) };
}

// A value of the problem with g = 9,81 (or 9,8) instead of 10 N/kg.
function altValuesOf(pb, sym) {
  if (!('g' in pb.data) || pb.data.g !== 10) return [];
  const out = [];
  for (const g of [9.81, 9.8]) {
    try {
      const env = solveAll(pb.formulas, { ...pb.data, g });
      if (Number.isFinite(env[sym])) out.push(env[sym]);
    } catch { /* none */ }
  }
  return out;
}

// The value the problem gives with g = 9,81 (or 9,8) instead of 10 N/kg.
function altValues(pb) {
  if (!('g' in pb.data) || pb.data.g !== 10) return [];
  const out = [];
  for (const g of [9.81, 9.8]) {
    try {
      const env = solveAll(pb.formulas, { ...pb.data, g });
      if (Number.isFinite(env[pb.find])) out.push(env[pb.find]);
    } catch { /* none */ }
  }
  return out;
}

function numbersVerdict(pb, state, q, step) {
  const { v, d } = q;
  if (d && !dimEq(d, pb.findDim)) {
    return { kind: 'wrong', step, message: t('Les unités de ce calcul donnent des {a}, pas des {u}.', { a: formatDim(d), u: formatDim(pb.findDim) }) };
  }
  const right = close(v, pb.valueSI, 5e-3) || altValues(pb).some((x) => close(v, x, 5e-3));
  if (!right) {
    const trap = (pb.traps || []).find((x) => close(v, x.value * pb.unit.f, 0.02));
    return { kind: 'wrong', step, rule: trap?.rule ?? null, message: t('Ce calcul ne donne pas la bonne valeur : vérifie les données, en unités SI.') };
  }
  const notes = [];
  if (!d) notes.push(t('Écris les unités entre crochets à côté des nombres : 12 [m].'));
  if (!close(v, pb.valueSI, 5e-3)) notes.push(t('L\'énoncé prend g = 10 N/kg, c\'est accepté.'));
  state.computed = v;
  return { kind: 'ok', step, note: notes.join(' '), ...autoCompute(pb, state) };
}

// The calculator's result, shown only once an estimate was written.
export function autoCompute(pb, state) {
  if (state.computed == null) return {};
  if (state.estimate == null) return { pending: true, message: t('Fais d\'abord une estimation (avec « ≈ ») : la calculatrice ne donne son résultat qu\'après.') };
  const v = state.computed;
  const ratio = state.estimate / v;
  const ok = ratio >= 1 / 3 && ratio <= 3;
  state.shown = true;
  return {
    display: { value: v / pb.unit.f, unit: pb.unitShown, coherent: ok },
    message: ok ? t('Ta calculatrice donne ce résultat ; ton estimation est proche : c\'est cohérent. ✓') : t('Ta calculatrice donne ce résultat, loin de ton estimation : l\'un des deux est faux.'),
  };
}

// « E = 1500 [W] · 240 [s] »: an intermediate value of a chain, checked
// against its own value.
function leadOf(pb, sides) {
  if (sides.length < 2 || !pb.all.includes(sides[0])) return null;
  return canon(pb, sides.shift());
}
function judgeInter(pb, state, sym, q) {
  if (q.d && pb.dims[sym] && !dimEq(q.d, pb.dims[sym])) return { kind: 'wrong', step: 'inter', message: t('Les unités de ce calcul ne sont pas celles de {s}.', { s: symText(sym) }) };
  const want = pb.values[sym];
  const alt = altValuesOf(pb, sym);
  if (!close(q.v, want, 5e-3) && !alt.some((x) => close(q.v, x, 5e-3))) return { kind: 'wrong', step: 'inter', message: t('Ce n\'est pas la valeur de {s} : vérifie les données, en unités SI.', { s: symText(sym) }) };
  return { kind: 'ok', step: 'inter', note: t('{s} vaut bien cela.', { s: symText(sym) }) };
}

function judgeNumbers(pb, state, s) {
  const sides = s.split('=').map((x) => x.trim()).filter(Boolean);
  const lead = leadOf(pb, sides);
  let qs;
  try { qs = sides.map(readQuantity); } catch {
    return { kind: 'parse', message: t('Je n\'arrive pas à lire ce calcul. Écris les nombres et leurs unités entre crochets : 4200 [J]/(10 [N/kg] · 12 [m]).') };
  }
  if (lead && pb.intermediates.includes(lead)) return judgeInter(pb, state, lead, qs[qs.length - 1]);
  // Every side of the line must agree with the first.
  for (let i = 1; i < qs.length; i++) {
    const simple = readValueUnit(sides[i]);
    const tol = simple ? Math.max(5e-3, simple.n.ulp / 2 / Math.abs(simple.n.v)) : 5e-3;
    if (!close(qs[i].v, qs[0].v, tol)) return { kind: 'wrong', step: 'nombres', message: t('Les deux côtés du « = » n\'ont pas la même valeur.') };
  }
  return numbersVerdict(pb, state, qs[0], 'nombres');
}

// A line of numbers alone, no unit, no ≈: the calculation, or an estimate.
function judgeDigits(pb, state, s) {
  const sides = s.split('=').map((x) => x.trim()).filter(Boolean);
  const lead = leadOf(pb, sides);
  let qs;
  try { qs = sides.map(readQuantity); } catch { return { kind: 'parse', message: t('Je n\'arrive pas à lire cette ligne.') }; }
  if (lead && pb.intermediates.includes(lead)) return judgeInter(pb, state, lead, qs[qs.length - 1]);
  const v = qs[0].v;
  const exact = close(v, pb.valueSI, 5e-3) || altValues(pb).some((x) => close(v, x, 5e-3));
  if (!exact && maxSig(qs[0].node) <= 2 && v > 0 && Math.max(v / pb.valueSI, pb.valueSI / v) <= 3) {
    return judgeEstimate(pb, state, `${sides[0]} ≈ ${sides[sides.length - 1]}`);
  }
  return numbersVerdict(pb, state, qs[0], 'nombres');
}

function judgeEstimate(pb, state, s) {
  const sides = s.split(/[≈=]/).map((x) => x.trim()).filter(Boolean);
  if (sides.length > 1 && pb.all.includes(sides[0])) sides.shift();
  let qs;
  try { qs = sides.map((x) => (readValueUnit(x)?.u ? { v: readValueUnit(x).n.v * readValueUnit(x).u.f, node: parse(String(readValueUnit(x).n.v), []) } : readQuantity(x))); } catch {
    return { kind: 'parse', message: t('Je n\'arrive pas à lire cette estimation. Par exemple : 4000/(10 · 10) ≈ 40.') };
  }
  if (maxSig(qs[0].node) > 2) return { kind: 'wrong', step: 'estimation', message: t('Arrondis davantage : un ou deux chiffres significatifs suffisent, pour calculer de tête.') };
  const est = qs[qs.length - 1].v;
  if (qs.length > 1 && !(Math.max(qs[0].v / est, est / qs[0].v) <= 1.5)) return { kind: 'wrong', step: 'estimation', message: t('Ton calcul de tête est faux : les deux côtés du « ≈ » sont trop loin.') };
  if (!(est > 0)) return { kind: 'wrong', step: 'estimation', message: t('Une estimation est un nombre positif.') };
  const ratio = est / pb.valueSI;
  if (ratio < 1 / 3 || ratio > 3) {
    const p = Math.round(Math.log10(ratio));
    return { kind: 'wrong', step: 'estimation', rule: p !== 0 && Math.abs(Math.log10(ratio) - p) < 0.4 ? 'ph_estimate_power10' : null, message: t('Cette estimation est trop loin : vérifie les puissances de 10 et les unités.') };
  }
  state.estimate = est;
  return { kind: 'ok', step: 'estimation', note: t('Bonne estimation.'), ...autoCompute(pb, state) };
}

// « m = 35 kg », « 0,035 t », « 35 » → the number in the unit of the answer
// field, as text with the digits written → {text} or {message}.
export function toAnswerText(pb, s) {
  const sides = tidy(s).split('=').map((x) => x.trim());
  const last = sides[sides.length - 1];
  const r = readValueUnit(last);
  if (!r) return { message: t('Écris le résultat ainsi : {s} = 35 kg.', { s: symText(pb.find) }) };
  if (r.u && !dimEq(r.u.d, pb.findDim)) return { message: t('Ce n\'est pas une unité de {s}.', { s: symText(pb.find) }), wrongUnit: true };
  const f = r.u ? r.u.f / pb.unit.f : 1;
  const text = close(f, 1) ? last.match(/^-?\d[\d.,]*(?:\s?×\s?10\^\(?-?\d+\)?)?/)[0].replace(/\s/g, '') : String(Number((r.n.v * f).toPrecision(Math.max(r.n.sig, 2)))).replace('.', ',');
  return { text };
}

function judgeResult(pb, state, s) {
  const a = toAnswerText(pb, s);
  if (a.wrongUnit) return { kind: 'wrong', step: 'resultat', message: a.message };
  if (!a.text) return { kind: 'parse', message: a.message };
  const c = checkPhys({ ...pb.item, physTraps: pb.traps }, a.text);
  if (c.kind === 'done') { state.answer = a.text; return { kind: 'ok', step: 'resultat', answer: a.text }; }
  if (c.kind === 'stay') return { kind: 'parse', message: c.message };
  return { kind: 'wrong', step: 'resultat', rule: c.rule, message: t('Ce n\'est pas le bon résultat.') };
}

function judgeData(pb, state, s) {
  const sides = s.split('=').map((x) => x.trim());
  const sym = canon(pb, sides[0]);
  if (pb.intermediates.includes(sym)) {
    for (const x of sides.slice(1)) {
      const r = readValueUnit(x);
      const v = judgeInter(pb, state, sym, { v: r.n.v * (r.u ? r.u.f : 1), d: r.u ? r.u.d : null });
      if (v.kind !== 'ok') return v;
    }
    return { kind: 'ok', step: 'inter', note: t('{s} vaut bien cela.', { s: symText(sym) }) };
  }
  if (!(sym in pb.data)) return { kind: 'wrong', step: 'donnees', message: t('{s} n\'est pas donnée dans l\'énoncé.', { s: symText(sym) }) };
  const want = pb.data[sym];
  const dim = pb.dims[sym];
  for (const x of sides.slice(1)) {
    const r = readValueUnit(x);
    if (r.u && dim && !dimEq(r.u.d, dim)) return { kind: 'wrong', step: 'donnees', message: t('Ce n\'est pas une unité de {s}.', { s: symText(sym) }) };
    const v = r.n.v * (r.u ? r.u.f : 1);
    const okAlt = sym === 'g' && [9.81, 9.8].some((g) => close(v, g, 1e-3));
    if (!close(v, want, 2e-3) && !okAlt) {
      if (pb.range) return { kind: 'wrong', step: 'donnees', rule: 'rg_same_ends', message: t('Ce n\'est pas la valeur à prendre pour {s} : quelle extrémité de sa fourchette pousse le résultat dans le bon sens ?', { s: symText(sym) }) };
      return { kind: 'wrong', step: 'donnees', rule: !r.u ? 'ph_not_si' : null, message: r.u ? t('Ce n\'est pas la valeur de {s} dans l\'énoncé.', { s: symText(sym) }) : t('Sans unité, ce nombre est lu en unités SI : ce n\'est pas {s}.', { s: symText(sym) }) };
    }
  }
  return { kind: 'ok', step: 'donnees' };
}

// ---------- the whole chain ----------

// Steps of a guided item still to do, before the answer.
export function missingSteps(state) {
  return (state.steps || STEPS).filter((s) => s !== 'resultat' && !state.done.has(s));
}

// steps: the steps of this question (six for a calculation, two for
// isolating a letter or for writing a unit in base units).
export function newPhysState(steps = STEPS) {
  return { steps, done: new Set(), iso: null, estimate: null, computed: null, answer: null };
}

// The next step of a guided item, and its hint.
export function nextStep(state) {
  return (state.steps || STEPS).find((s) => !state.done.has(s)) || null;
}

export function hintFor(pb, step, n = 1) {
  const F = (src) => src;
  if (pb.unitChain) {
    if (step === 'unites') return n <= 1 ? t('Remplace l\'unité par ce qu\'elle vaut, par une formule qui la contient : 1 W = 1 J/s, 1 J = 1 N·m, 1 N = 1 kg·m/s².') : t('Écris une chaîne : W = J/s = N·m/s = …');
    return t('La dernière unité de ta chaîne ne contient que kg, m, s, K, A : c\'est ta réponse.');
  }
  if (pb.isoOnly) {
    if (step === 'formule') return n <= 1 ? t('Recopie la formule de l\'énoncé, ou une égalité vraie qui en découle.') : t('Par exemple : {f}', { f: pb.item.prompt.replace(/<[^>]+>/g, '').match(/dans (.*?)\.?$/)?.[1] || pb.iso });
    return n <= 1 ? t('Fais la même opération des deux côtés, jusqu\'à avoir {v} seule d\'un côté.', { v: symText(pb.find) }) : t('Par exemple : {f}', { f: pb.iso });
  }
  if (n <= 1) return t(STEP_ASK[step]);
  const find = symText(pb.find);
  switch (step) {
    case 'formule': return t('Par exemple : {f}', { f: F(pb.formulas.map((f) => f.src).join(' ; ')) });
    case 'isoler': return pb.iso ? t('Par exemple : {f}', { f: pb.iso }) : t('Divise ou multiplie les deux côtés pour laisser {s} seule.', { s: find });
    case 'unites': {
      const want = formatDim(pb.findDim);
      return t('Par exemple : [J]/([N/kg] · [m]) = … = {u}. Rappel : 1 J = 1 kg·m²/s², 1 N/kg = 1 m/s².', { u: want });
    }
    case 'estimation': return t('Arrondis chaque donnée à un chiffre ({d}), puis calcule ton expression de tête et écris « ≈ » devant le résultat.', { d: Object.entries(pb.data).map(([s, v]) => `${symText(s)} ≈ ${String(Number(v.toPrecision(1))).replace('.', ',')} ${quantityOf(s)?.unit ?? ''}`.trim()).join(' ; ') });
    case 'nombres': return t('Les données en SI : {d}. Écris-les avec leur unité entre crochets, par exemple 12 [m].', { d: Object.entries(pb.data).map(([s, v]) => `${symText(s)} = ${String(Number(v.toPrecision(6))).replace('.', ',')} ${quantityOf(s)?.unit ?? ''}`.trim()).join(' ; ') });
    default: return t('Écris {s} = … avec son unité.', { s: find });
  }
}

export { toHtml };
