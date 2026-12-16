// Math input: a calculator-style line with a caret, drawn in 2D as you
// type (stacked fractions, raised exponents, radicals, |…|), plus an
// on-screen keypad and keyboard support. The model stays a list of
// characters with a caret; the drawing reads its structure the way the
// parsers do (js/math/algebra.js, js/cas/parse.js). A key may insert
// several characters at once (« sin( »); it is then one chunk for the caret
// and for ⌫. With `keysets`, tabs switch between several keypads (spec
// §11); js/ui/keys-needed.js adds the keys the item needs (keysForItem).

import { h, play } from './dom.js';
import { t as tr, LANG } from '../i18n.js';
import { esc } from '../math/expr.js';

export const KEYSETS = {
  int: ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'back', '0', 'ok'],
  frac: ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'frac', '0', 'back'],
  dec: ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'back'],
  fracdec: ['1', '2', '3', 'frac', '4', '5', '6', ',', '7', '8', '9', 'back', 'left', '0', 'right', ''],
  ops: ['1', '2', '3', 'frac', '+', '4', '5', '6', '(', '-', '7', '8', '9', ')', '×', 'left', '0', 'right', 'back', '÷'],
  // Signed numbers: "-" is the sign key.
  rel: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '-', '0', 'back'],
  relfrac: ['1', '2', '3', 'frac', '4', '5', '6', '-', '7', '8', '9', 'back', 'left', '0', 'right', ''],
  reldec: ['1', '2', '3', ',', '4', '5', '6', '-', '7', '8', '9', 'back', 'left', '0', 'right', ''],
  // A product of prime factors (2^3×3^2×5) and a simplified root (6√2).
  prod: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '×', '0', '^', 'left', 'back', 'right'],
  surd: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '√', '0', 'back'],
  // Algebra: letters, brackets, powers, = for equations.
  // Every keypad for letters has the fraction, the power, √ and both brackets.
  alg: ['1', '2', '3', 'x', '(', ')', '4', '5', '6', '+', '-', '^', '7', '8', '9', '×', 'frac', '√', 'left', '0', 'right', 'back', ',', 'a', 'b', 'y', '÷', 'π', '', ''],
  eqset: ['1', '2', '3', 'x', '=', '4', '5', '6', '+', '-', '7', '8', '9', '×', 'frac', '(', ')', '^', '√', ';', 'left', '0', 'right', 'back', ','],
  sys: ['1', '2', '3', 'x', 'y', '4', '5', '6', '+', '-', '7', '8', '9', '×', 'frac', '(', ')', '^', '√', '=', 'left', '0', 'right', 'back', ';'],
  algeq: ['1', '2', '3', 'x', '(', ')', '4', '5', '6', '+', '-', '^', '7', '8', '9', '×', 'frac', '=', 'left', '0', 'right', 'back', ',', '√'],
  // Free lines with powers and roots.
  opsx: ['1', '2', '3', 'frac', '+', '4', '5', '6', '(', '-', '7', '8', '9', ')', '×', '^', '0', '√', ',', '÷', '', 'left', 'right', 'back', ''],
  // University (spec §11). calc: numbers, operations, x y t, π, e; the
  // functions are in calcfn. calcx adds d(…) and ′ (∫ Σ lim ε come with U2).
  calc: ['1', '2', '3', 'x', '(', ')', 'back', '4', '5', '6', 'y', '+', '-', '×', '7', '8', '9', 't', 'frac', '^', '√', '0', ',', 'π', 'e', 'left', 'right', ''],
  calcx: ['1', '2', '3', 'x', '(', ')', 'back', '4', '5', '6', '+', '-', '×', 'frac', '7', '8', '9', '^', '√', 'd(', "'", '0', ',', 'π', 'e', 'left', 'right', ''],
  calcfn: ['sin(', 'cos(', 'tan(', 'exp(', 'ln(', 'Log(', 'sinh(', 'cosh(', 'tanh(', 'arctan(', 'arcsin(', 'arccos(', '√(', '|', 'left', 'back'],
  relation: ['=', '<', '≤', '>', '≥', '≠'],
  greek: ['ε', 'δ', 'λ', 'θ', 'φ', 'α', 'β', 'μ', 'σ', 'ω', 'ρ', 'back'],
  // Step U1: sets and intervals, connectives, complex numbers, the letters
  // of an identity or a division.
  set: [']', '[', ';', '{', '}', '∪', '∩', '∖', '∞', '∈', 'ℝ', 'ℕ', 'ℤ', '∅', '∧', '∨', '¬', 'back'],
  logic: ['∀', '∃', '¬', '⇒', '⇔', '∧', '∨', '∈', '(', ')', ',', 'back'],
  cplx: ['i', 'conj(', 'Re(', 'Im(', 'arg(', '|', '(', ')', 'left', 'right', 'back'],
  // Trigonometry (G3): the integer k of families, degrees, cot, the letters
  // of substitutions (X = cos x, t = tan(x/2)) and « ou ».
  trig: ['k', '°', 'π', 'cot(', 'X', 't', '∨', 'back'],
  letters: ['a', 'b', 'c', 'd', 'A', 'B', 'N', 'D', 'λ', '=', ';', 'back'],
  // Step U1b: sums and sequences. Σ writes sum(terme, k, début, fin).
  seq: ['n', 'k', 'j', 'sum(', ',', '(', ')', 'u', '_', 'q', 'r', '!', 'back'],
  // Step U1b (G2): exponentials, logarithms in a base, hyperbolic functions.
  // Step U1b (G1): absolute values, a parameter m, named sets S₁, the domain D.
  ineq: ['|', '√(', 'm', 'S', '_', 'D', '(', ')', 'left', 'right', 'back'],
  explog: ['e^(', 'ln(', 'log_', 'sinh(', 'cosh(', 'tanh(', 'argsh(', 'argch(', 'argth(', '√(', '(', ')', 'left', 'right', 'back'],
  // Step U2: integrals int(f, x) and int(f, x, a, b), brackets [F] from a to
  // b, limits, one-sided bounds 0⁺ 1⁻, the constant C, the remainder ε(x).
  anal: ['int(', 'bracket(', 'lim(', ',', 'C', 'ε(x)', 'o(', '⁺', '⁻', '∞', 't', '(', ')', 'left', 'right', 'back'],
  // Step U4 (A1, sequences): factorials n!, (n + 1)!, the index m of a subsequence.
  fact: ['!', 'n', 'm', 'k', '(', ')', '^', 'left', 'right', 'back'],
};
// Step U3: lines of matrices typed as text (« (1 ; 2) », det, Aᵀ, A⁻¹).
// Step U5: analytic geometry: coordinates, parameters, points and vectors
// (vec(A,B), ·, ∧, ‖ ‖), « ou », the reduced frame X, Y, names Ω F S.
KEYSETS.geo = ['x', 'y', 'z', '=', ';', 't', 's', 'vec(', ',', '·', '∧', '‖', 'X', 'Y', 'Ω', 'F', ':', ' ou ', 'λ', 'back'];
KEYSETS.pts = ['A', 'B', 'C', 'D', 'M', 'P', 'Q', 'H', 'I', 'T', 'u', 'v', 'w', 'n', "'", '_', 'back'];
KEYSETS.mat = ['1', '2', '3', '(', ')', ';', 'back', '4', '5', '6', '+', '-', '×', 'frac', '7', '8', '9', '^', '√', 'λ', '0', ',', '[', ']', '|', 'left', 'right'];
// Step U7: probabilities and statistics (C(n, k), A(n, k), n!, Φ, Φ⁻¹,
// intervals [a ; b], ≈, %).
KEYSETS.stat = ['C(', 'A(', '!', ';', 'Φ(', 'Φ⁻¹(', '≈', '%', '[', ']', '√(', 'e^(', 'ln(', '(', ')', 'left', 'right', 'back'];

// Tab names of the keypads.
const TAB_LABEL = { scratch: '( + − )', anal: '∫ lim', mat: '[ ]', calc: '123', calcx: '123', calcfn: 'f(x)', relation: '= <', greek: 'αβ', set: '{ ; }', logic: '∀∃', cplx: 'i', letters: 'abc', seq: 'Σ n', explog: 'eˣ ln', ineq: '|x| m', trig: 'kπ' };

// Step U5.
TAB_LABEL.geo = 'xyz ‖‖';
TAB_LABEL.pts = 'A B u';
TAB_LABEL.fact = 'n!'; // step U4
TAB_LABEL.stat = 'C Φ'; // step U7
// Physics written solutions (js/ui/phys-keys.js).
Object.assign(TAB_LABEL, { physnum: '123', physunits: '[kg]', az: 'abc', AZ: 'ABC', grec: 'αβΔ' });

const LABEL = {
  '[]': '[ ]', ' ': '␣',
  'int(': '∫( , x)', 'bracket(': '[F]ₐᵇ', 'lim(': 'lim( , x, a)', 'o(': 'o( )',
  back: '⌫', left: '◀', right: '▶', ok: '✓', '-': '−', '√': '√', "'": '′', 'd(': 'd/dx', '√(': '√( )', 'sum(': 'Σ( , k, , )',
  '^': '<span class="key-pow">▢<sup>n</sup></span>',
  frac: '<span class="key-frac"><span>▢</span><span>▢</span></span>',
};
// Step U5.
Object.assign(LABEL, { 'vec(': 'AB⃗', ' ou ': 'ou', ' et ': 'et' });
Object.assign(LABEL, { 'C(': 'C(n, k)', 'A(': 'A(n, k)', 'Φ(': 'Φ( )', 'Φ⁻¹(': 'Φ⁻¹( )' }); // step U7

// English (js/i18n.js): the answer keeps the French input language, which
// the parsers and checkers read (decimal comma, « ou », « et »); only what
// the student sees changes. The keys show « or », « and », and the comma of
// a number is drawn as a point (decimalComma below).
if (LANG === 'en') Object.assign(LABEL, { ' ou ': 'or', ' et ': 'and', "s'annulent": 'cancel' });
// Functions whose arguments are separated by commas: a comma inside them
// is a separator, not a decimal comma.
const MULTI_ARG = new Set(['int(', 'bracket(', 'lim(', 'sum(', 'd(', 'pd(', 'C(', 'A(', 'vec(', 'o(', 'min(', 'max(']);


// ---------- the typed line: a list of characters and a caret ----------
// MathModel holds the characters and the caret, without the DOM, so that
// tests can press keys. MathInput draws it and adds the keypad.

export const NAV = new Set(['back', 'left', 'right', 'ok', 'enter', '']);
// Function names typed letter by letter (« sin » then « ( »): drawn upright.
export const FN_NAMES = new Set(['sin', 'cos', 'tan', 'cot', 'exp', 'ln', 'log', 'Log', 'sinh', 'cosh', 'tanh', 'arcsin', 'arccos', 'arctan', 'argsh', 'argch', 'argth', 'sh', 'ch', 'th', 'Re', 'Im', 'arg', 'conj', 'det', 'tr', 'max', 'min', 'sgn', 'lim', 'int', 'sum', 'vec', 'pd', 'Pr', 'Var', 'Cov']);
const isNumChar = (c) => /^[0-9,.]$/.test(c);
export const isLetter = (c) => c.length === 1 && (/\p{L}/u.test(c) || c === '∞');
const isOpenChunk = (c) => c.length > 1 && c.endsWith('(');

// The structure of the typed characters, read the way the parsers read
// it: a fraction bar takes the factor just before it and the factor just
// after it (3/4x is ¾·x, 12/x^2 has x² below), ^ takes one atom (a group
// for x^(n+1)), √ one atom (√2, √x, √(x+1)). Brackets around a numerator, a
// denominator, an exponent or a radicand are « hidden »: not drawn, as in
// the question. → {items, hidden, dead, groups}
//   hidden  indices of brackets that are not drawn
//   dead    caret positions that look like a neighbour (just outside a
//           hidden bracket, inside a structure): the caret skips them
//   groups  hidden groups by the index of their « ( »: {open, close, role}
export function layoutChars(chars) {
  const n = chars.length;
  const hidden = new Set();
  const groups = new Map();
  let p = 0;

  const hide = (node, role) => {
    if (!node || node.k !== 'grp' || node.fn != null || chars[node.open] !== '(' || node.close == null) return;
    node.hide = true;
    node.role = role;
    hidden.add(node.open);
    hidden.add(node.close);
    groups.set(node.open, node);
  };

  function seq(stop) {
    const items = [];
    while (p < n) {
      const c = chars[p];
      if (stop.paren && c === (stop.close || ')')) break;
      if (c === '|' && stop.abs && items.length) break;
      const f = fracChain(stop);
      if (f) { items.push(f); continue; }
      items.push({ k: 'ch', i: p, start: p, end: p + 1 });
      p++;
    }
    return items;
  }
  function fracChain(stop) {
    let num = power(stop);
    if (!num && chars[p] !== '/') return null;
    while (chars[p] === '/') {
      const bar = p++;
      hide(num, 'num');
      const den = power(stop);
      hide(den, 'den');
      num = { k: 'frac', num, bar, den, start: num ? num.start : bar, end: p };
    }
    return num;
  }
  function power(stop) {
    let b = atom(stop);
    if (!b) return null;
    while (chars[p] === '^') {
      const at = p++;
      let e;
      if (chars[p] === '-') {
        const i = p++;
        const a = atom(stop);
        e = { k: 'neg', i, a, start: i, end: p };
      } else e = atom(stop);
      hide(e, 'exp');
      b = { k: 'pow', b, at, e, start: b.start, end: p };
    }
    return b;
  }
  function atom(stop) {
    const c = chars[p];
    if (c == null) return null;
    const s = p;
    if (isNumChar(c)) {
      while (p < n && isNumChar(chars[p])) p++;
      return { k: 'num', s, start: s, end: p };
    }
    if (c === '(' || isOpenChunk(c)) return group(null);
    // [kg], [m/s^2]: units in brackets (physics lines) group like a bracket,
    // so that a fraction bar takes them whole. Not intervals or matrices
    // (« ; » or « , » inside).
    if (c === '[') {
      let e = p + 1;
      while (e < n && chars[e] !== ']' && chars[e] !== '[' && chars[e] !== ';' && chars[e] !== ',') e++;
      if (chars[e] === ']') return group(null, ']');
    }
    if (c === '√') {
      p++;
      const a = atom(stop);
      hide(a, 'rad');
      return { k: 'sqrt', at: s, a, start: s, end: p };
    }
    if (c === '|' && !stop.abs) {
      p++;
      const body = seq({ abs: true });
      if (chars[p] === '|') { const close = p++; return { k: 'abs', open: s, close, body, start: s, end: p }; }
      // No closing bar: the bar stays a plain character.
      p = s + 1;
      return { k: 'ch', i: s, start: s, end: p };
    }
    if (isLetter(c)) {
      // sin(…) typed letter by letter.
      let e = s;
      while (e < n && /^[a-zA-Z]$/.test(chars[e])) e++;
      if (e - s >= 2 && chars[e] === '(' && FN_NAMES.has(chars.slice(s, e).join(''))) {
        p = e;
        return group(s);
      }
      p++;
      // A hat or another combining mark stays on its letter (f̂).
      while (p < n && /^\p{M}$/u.test(chars[p])) p++;
      return { k: 'ch', i: s, start: s, end: p, letter: true };
    }
    if (c.length > 1) { p++; return { k: 'ch', i: s, start: s, end: p }; }
    return null;
  }
  function group(fn, closer = ')') {
    const open = p++;
    const body = seq({ paren: true, close: closer });
    let close = null;
    if (chars[p] === closer) close = p++;
    const g = { k: 'grp', open, close, body, fn, start: fn ?? open, end: p };
    // √( and e^( draw their own structure: the closing bracket is not shown.
    if (close != null && (chars[open] === '√(' || chars[open] === 'e^(')) hidden.add(close);
    return g;
  }

  const items = seq({});
  const dead = new Set();
  for (const g of groups.values()) dead.add(g.role === 'num' ? g.close + 1 : g.open);
  return { items, hidden, dead, groups };
}

// Every node of a layout, depth first.
export function walkLayout(items, fn) {
  for (const it of items || []) {
    if (!it) continue;
    fn(it);
    for (const k of ['body', 'num', 'den', 'b', 'e', 'a']) {
      const v = it[k];
      if (Array.isArray(v)) walkLayout(v, fn);
      else if (v && typeof v === 'object') walkLayout([v], fn);
    }
  }
}

// The text of the typed characters: a numerator, a denominator or an
// exponent that holds one thing is written without its hidden brackets
// ((7)/11 and 3/(4) are 7/11 and 3/4, x^(2) is x^2, 10^(-3) is 10^-3).
export function valueOf(chars) {
  const L = layoutChars(chars);
  const drop = new Set();
  // One thing (or minus one thing in an exponent), and no digit right after
  // that would glue to it (1/(2)3 stays).
  // Under a bar: anything but another fraction. In an exponent: a number
  // or a letter, or minus a number (10^-3); e^(-x) keeps its brackets.
  const plain = (it) => it.k === 'num' || (it.k === 'ch' && it.letter);
  const single = (g, role) => (role === 'den'
    ? g.body.length === 1 && g.body[0].k !== 'frac'
    : (g.body.length === 1 && plain(g.body[0])) || (g.body.length === 2 && chars[g.body[0].i] === '-' && g.body[1].k === 'num'));
  // A digit right after would glue to it (1/(2)3, 1/(2),5 stay).
  const glues = (i) => /[0-9]/.test(chars[i] ?? '') || (/[,.]/.test(chars[i] ?? '') && /[0-9]/.test(chars[i + 1] ?? ''));
  // A numerator typed in its box ((7)/11, the fraction key first) is 7/11,
  // unless what comes before would glue to it (2(7)/11, x(7)/11 stay).
  const gluesBefore = (i) => /[0-9,.)\]!π]/.test(chars[i] ?? '') || isLetter(chars[i] ?? '');
  walkLayout(L.items, (it) => {
    const g = it.k === 'frac' ? it.den : it.k === 'pow' ? it.e : null;
    const role = it.k === 'frac' ? 'den' : 'exp';
    if (g && g.hide && g.role === role && single(g, role) && !glues(g.close + 1)) { drop.add(g.open); drop.add(g.close); }
    const n = it.k === 'frac' ? it.num : null;
    if (n && n.hide && n.role === 'num' && n.body?.length === 1 && n.body[0].k !== 'frac' && !gluesBefore(n.open - 1)) { drop.add(n.open); drop.add(n.close); }
  });
  return chars.filter((_, i) => !drop.has(i)).join('');
}

// Moves a caret off the positions the drawing does not show apart.
export function settle(L, caret, dir = 1, n = Infinity) {
  let c = caret;
  while (L.dead.has(c) && c > 0 && c < n) c += dir;
  return Math.max(0, Math.min(n, c));
}

// Can the character before the caret end an atom (a number, a letter, a
// closing bracket…)? Then ^ and the fraction bar can follow it.
function endsAtom(chars, c) {
  const prev = chars[c - 1];
  if (prev == null) return false;
  if (prev === '|') return chars.slice(0, c).filter((x) => x === '|').length % 2 === 0;
  if (prev.length > 1) return !prev.endsWith('(') && !prev.endsWith(' ');
  if (/^\p{M}$/u.test(prev)) return endsAtom(chars, c - 1);
  return /[0-9)\]!'′∞π]/.test(prev) || isLetter(prev);
}

export class MathModel {
  constructor() {
    this.chars = [];
    this.caret = 0;
  }

  get value() { return valueOf(this.chars); }

  set(str) {
    this.chars = [...String(str).replace(/−/g, '-')];
    this.caret = this.chars.length;
  }

  layout() { return layoutChars(this.chars); }

  insert(c) {
    this.chars.splice(this.caret, 0, c);
    this.caret++;
  }

  // Applies a key. → false when the key is refused here (the field shakes).
  pressKey(k) {
    const ch = this.chars;
    const c = this.caret;
    const L = this.layout();
    const n = ch.length;
    if (k === 'back') return this.backspace(L);
    if (k === 'left') { this.caret = settle(L, Math.max(0, c - 1), -1, n); return true; }
    if (k === 'right') { this.caret = settle(L, Math.min(n, c + 1), 1, n); return true; }
    if (k === 'frac') {
      // At the end of a numerator, the fraction key goes to the denominator.
      if (ch[c] === '/') { this.caret = settle(L, c + 1, 1, n); return true; }
      if (ch[c] === ')' && L.hidden.has(c) && ch[c + 1] === '/') { this.caret = settle(L, c + 2, 1, n); return true; }
      // After something: it goes on top, and the caret waits in the
      // denominator, which takes everything typed (1/(I×U), 1/(3+4)) until
      // ▶ or « ) » leaves it.
      if (endsAtom(ch, c)) {
        ch.splice(c, 0, '/', '(', ')');
        this.caret = c + 2;
        return true;
      }
      // Nothing to put on top: an empty fraction, the caret in the numerator.
      ch.splice(c, 0, '(', ')', '/', '(', ')');
      this.caret = c + 1;
      return true;
    }
    if (k === '^') {
      // An exponent needs something to raise. Like the fraction: a raised
      // box, the caret waits in it (x^(n+1), 10^(-3)) until ▶ or « ) ».
      if (!endsAtom(ch, c)) return false;
      ch.splice(c, 0, '^', '(', ')');
      this.caret = c + 2;
      return true;
    }
    // A closing bracket typed before one that is already there steps over it.
    if (k === ')' && ch[c] === ')') { this.caret = settle(L, c + 1, 1, n); return true; }
    // « ] » closes the unit: out of a denominator or an exponent first
    // ([N/kg], [m/s^2] typed on a keyboard).
    if (k === ']') {
      let j = c;
      while (ch[j] === ')' && L.hidden.has(j)) j++;
      if (ch[j] === ']') { this.caret = settle(L, j + 1, 1, n); return true; }
    }
    // The key [ ] of units (physics): both brackets, the caret inside.
    if (k === '[]') { ch.splice(c, 0, '[', ']'); this.caret = c + 1; return true; }
    // = and ; never belong under a bar or in an exponent: step out first.
    if (k === '=' || k === ';' || k === '≈') {
      for (let g = this.holder(); g; g = this.holder()) this.caret = settle(this.layout(), g.close + 1, 1, ch.length);
    }
    // An opening bracket brings its closing one: what follows goes inside.
    if (k && (k === '(' || isOpenChunk(k))) {
      ch.splice(this.caret, 0, k, ')');
      this.caret += 1;
      return true;
    }
    if (k) this.insert(k);
    return true;
  }

  // The hidden group (denominator, exponent…) the caret is directly in:
  // null inside visible brackets or a function, C(9;3) keeps its « ; ».
  holder() {
    let best = null;
    walkLayout(this.layout().items, (g) => {
      if (g.k !== 'grp' || g.close == null) return;
      const at = g.fn ?? g.open;
      if (at < this.caret && this.caret <= g.close && (!best || at > (best.fn ?? best.open))) best = g;
    });
    return best?.hide ? best : null;
  }

  backspace(L) {
    const ch = this.chars;
    const c = this.caret;
    if (c === 0) return true;
    const b = c - 1;
    if (ch[b] === '(' && L.hidden.has(b)) {
      const g = L.groups.get(b);
      if (g.close === c) {
        // An empty slot: the empty fraction goes away whole.
        if (ch.slice(b, b + 5).join('') === '()/()') { ch.splice(b, 5); this.caret = b; return true; }
        if (g.role === 'den' && ch[b - 1] === '/') {
          ch.splice(b - 1, 3);
          this.caret = b - 1;
          if (ch[b - 3] === '(' && ch[b - 2] === ')') { ch.splice(b - 3, 2); this.caret = b - 3; }
          return true;
        }
        ch.splice(b, 2);
        this.caret = b;
        return true;
      }
      // At the start of a denominator, an exponent or a radicand: the
      // fraction bar, ^ or √ goes. At the start of a numerator: step out.
      if (g.role !== 'num' && b > 0) { ch.splice(b - 1, 1); this.caret = b; return true; }
      this.caret = b;
      return true;
    }
    // Just after a hidden closing bracket: step into the group.
    if (ch[b] === ')' && L.hidden.has(b)) { this.caret = b; return true; }
    // An empty pair of brackets goes whole.
    if ((ch[b] === '(' || isOpenChunk(ch[b])) && ch[c] === ')') { ch.splice(b, 2); this.caret = settle(layoutChars(ch), b, -1, ch.length); return true; }
    ch.splice(b, 1);
    this.caret = settle(layoutChars(ch), b, -1, ch.length);
    return true;
  }
}

export class MathInput extends MathModel {
  constructor({ keys = 'frac', keysets = null, placeholder = '', onChange, onEnter } = {}) {
    super();
    // An item may give a list of keypad names, or tabs {id, keys} (the
    // « + » tab of keysForItem): they become tabs.
    this.tabs = tabsOf(keysets || keys);
    this.tab = 0;
    this.onChange = onChange;
    this.onEnter = onEnter;
    this.display = h('div.mi-display', { tabindex: 0, role: 'textbox', 'aria-label': tr('Ta réponse') });
    this.display.addEventListener('click', (e) => {
      const i = e.target.closest('[data-i]')?.dataset.i;
      if (i != null) { this.caret = settle(this.layout(), Number(i) + 1, 1, this.chars.length); this.render(); }
    });
    this.placeholder = placeholder;
    this.render();
  }

  // The keys of the tab shown, and of all tabs.
  get keyList() { return this.tabs[this.tab].keys; }
  get allKeys() { return this.tabs.flatMap((t) => t.keys); }

  set(str) {
    super.set(str);
    this.render();
  }

  press(k) {
    if (k === 'ok' || k === 'enter') { this.onEnter?.(); return; }
    if (!this.pressKey(k)) { this.flash(); return; }
    play('tap');
    this.render();
    this.onChange?.(this.value);
  }

  flash() {
    this.display.classList.remove('shake');
    void this.display.offsetWidth;
    this.display.classList.add('shake');
  }

  // Keyboard: digits, / + - * x : ( ) , . ^ r (root) ² Backspace, arrows, Enter.
  handleKey(e) {
    const allowed = new Set(this.allKeys);
    const letters = [...allowed].some((k) => /^[a-zA-Zπ]$/.test(k));
    const map = { '*': '×', ':': '÷', '/': 'frac', '.': ',', Backspace: 'back', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'enter' };
    if (allowed.has('[]')) { map['['] = '[]'; allowed.add(']'); }
    if (allowed.has('≈')) map['~'] = '≈';
    // Without letters on the keypad, x means × and r or v mean √.
    if (!letters) Object.assign(map, { x: '×', r: '√', v: '√' });
    let k = map[e.key] ?? e.key;
    // With letters, any letter of the alphabet can be typed, and spaces:
    // « x = 1 ou x = 2 » needs them around « ou ».
    if (letters && /^[a-zA-Z ]$/.test(k)) { e.preventDefault(); this.press(k); return; }
    allowed.add('enter'); allowed.add('back'); allowed.add('left'); allowed.add('right');
    if (k === '√' && !allowed.has('√') && allowed.has('√(')) k = '√(';
    if (k === '÷' && !allowed.has('÷')) k = null;
    if (k === '²' && allowed.has('^')) {
      e.preventDefault();
      this.press('^');
      this.press('2');
      return;
    }
    if (k && (allowed.has(k) || /^[0-9]$/.test(k))) {
      e.preventDefault();
      this.press(k);
    }
  }

  render() {
    this.display.innerHTML = renderChars(this.chars, this.caret) || `<span class="mi-ph">${esc(this.placeholder)}</span><span class="caret"></span>`;
  }

  // The keypad: tabs when there are several key sets.
  keypad() {
    if (this.tabs.length === 1) return this.pad(this.tabs[0]);
    const box = h('div.keypad-tabs');
    const row = h('div.keytab-row');
    const panel = h('div.keytab-panel');
    const show = (i) => {
      this.tab = i;
      panel.replaceChildren(this.pad(this.tabs[i]));
      row.querySelectorAll('button').forEach((b, j) => b.classList.toggle('active', j === i));
    };
    this.tabs.forEach((t, i) => row.appendChild(h('button.keytab', { type: 'button', 'data-set': t.id, title: t.id === 'auto' ? tr('Les autres touches de la question') : null, onclick: () => show(i) }, tabLabel(t, i))));
    box.append(row, panel);
    show(0);
    return box;
  }

  pad(tab) {
    const pad = h(`div.keypad.keys-${KEYSETS[tab.id] === tab.keys ? tab.id : 'custom'}`);
    for (const k of tab.keys) {
      if (!k) { pad.appendChild(h('span')); continue; }
      const letter = /^[a-zA-Zπα-ωΑ-Ω]$/.test(k);
      const word = k.length > 1 && /[a-z]/i.test(k) && !LABEL[k];
      const cls = /^[0-9]$/.test(k) ? 'key' : letter ? 'key key-fn key-letter' : word ? 'key key-fn key-word' : `key key-fn key-${k === '-' ? 'minus' : k.replace(/[^a-z]/g, '') || 'op'}`;
      // English: the comma of a keypad of numbers is the decimal point.
      const decimal = LANG === 'en' && k === ',' && tab.keys.includes('0') && !tab.keys.some((x) => MULTI_ARG.has(x));
      pad.appendChild(h('button', { class: cls, type: 'button', onclick: () => this.press(k), html: decimal ? '.' : LABEL[k] ?? esc(word ? k.replace(/\($/, '').trim() : k) }));
    }
    return pad;
  }
}

// ---------- tabs ----------

// Tabs from a keypad name, a list of names or a list of keys.
export function tabsOf(keys) {
  if (Array.isArray(keys) && keys.length && keys.every((t) => t && typeof t === 'object' && t.keys)) return keys.map((t) => ({ ...t }));
  if (Array.isArray(keys) && keys.length && keys.every((k) => k.length > 1 && KEYSETS[k])) return keys.map((id) => ({ id, keys: KEYSETS[id] }));
  if (Array.isArray(keys)) return [{ id: 'custom', keys }];
  return [{ id: keys, keys: KEYSETS[keys] || KEYSETS.frac }];
}

function tabLabel(t, i) {
  if (t.id === 'auto') return `+ ${t.keys.filter((k) => !NAV.has(k)).slice(0, 3).map((k) => (k === 'frac' ? '½' : k === '^' ? 'xⁿ' : k.replace(/\($/, '').trim())).join(' ')}`;
  return t.label || TAB_LABEL[t.id] || (i === 0 ? '123' : t.id);
}

// ---------- drawing ----------

const CARET = '<span class="caret"></span>';
// How some chunks are drawn while typing (step U2).
const CHUNK_SHOW = { 'int(': '∫(', 'bracket(': '[F](', 'lim(': 'lim(' };
if (LANG === 'en') Object.assign(CHUNK_SHOW, { ' ou ': ' or ', ' et ': ' and ', "s'annulent": 'cancel' });

// Is the comma at i the decimal comma of a number (drawn as a point in
// English)? After a digit, and not directly inside a function with several
// arguments or a bracket [ ] (matrices, lists).
function decimalComma(chars, i) {
  if (!/^[0-9]$/.test(chars[i - 1] ?? '')) return false;
  let depth = 0;
  for (let j = i - 1; j >= 0; j--) {
    const c = chars[j];
    if (c === ')' || c === ']') depth += 1;
    else if (c === '(' || c === '[' || isOpenChunk(c)) {
      if (depth === 0) return c !== '[' && !MULTI_ARG.has(c);
      depth -= 1;
    }
  }
  return true;
}

// Keys of several characters drawn as HTML, both on the key and in the
// line (physics symbols: E_p is E with p below). See registerChunks.
const CHUNK_HTML = {};
export function registerChunks(map) {
  for (const [k, v] of Object.entries(map)) { CHUNK_HTML[k] = v; LABEL[k] = v; }
}

function charHtml(chars, i, end = i + 1) {
  const c = chars[i];
  if (c.length > 1 && CHUNK_HTML[c]) return `<span class="m-chunk" data-i="${i}">${CHUNK_HTML[c]}</span>`;
  if (c.length > 1) return `<span class="m-fn" data-i="${i}">${esc(CHUNK_SHOW[c] ?? c)}</span>`;
  if (c === "'") return `<span class="m-op" data-i="${i}">′</span>`;
  if (isLetter(c)) return `<i class="m-var" data-i="${end - 1}">${esc(chars.slice(i, end).join(''))}</i>`;
  const show = c === '-' ? '−' : c === ',' && LANG === 'en' && decimalComma(chars, i) ? '.' : c;
  // A minus at the start, after a bracket or an operator is a sign.
  const prev = chars[i - 1];
  const sign = c === '-' && (i === 0 || '(+-×÷^=;'.includes(prev) || isOpenChunk(prev ?? ''));
  const cls = sign ? 'm-op m-neg' : '+-×÷=<>≤≥≠≈'.includes(c) ? 'm-op' : 'm-par';
  return `<span class="${cls}" data-i="${i}">${esc(show)}</span>`;
}

// Renders typed characters in 2D, with the caret. Gap g is the position
// before chars[g]; each gap is drawn once, inside the structure where the
// next character goes (after the digits of a denominator or an exponent:
// a digit typed there extends it).
export function renderChars(chars, caret = -1) {
  if (!chars.length) return '';
  const L = layoutChars(chars);
  const drawn = new Set();
  const gap = (g) => {
    if (drawn.has(g)) return '';
    drawn.add(g);
    return caret === g ? CARET : '';
  };
  const empty = (inner) => `<span class="mi-empty">${inner}</span>`;
  const seq = (items) => items.map(R).join('');
  const tail = (node) => node && (node.k === 'num' || (node.k === 'neg' && tail(node.a)));
  // The content of a box (numerator, denominator, exponent, radicand).
  const box = (node, from) => (node ? gap(from) + R(node) + (tail(node) ? gap(node.end) : '') : empty(gap(from)));

  function R(node) {
    switch (node.k) {
      case 'ch': return gap(node.i) + charHtml(chars, node.i, node.end);
      case 'num': {
        let s = '';
        for (let x = node.s; x < node.end; x++) s += `${gap(x)}<span data-i="${x}">${esc(chars[x])}</span>`;
        return s;
      }
      case 'neg': return `${gap(node.i)}<span class="m-op m-neg" data-i="${node.i}">−</span>${node.a ? R(node.a) : ''}`;
      case 'grp': return group(node);
      case 'frac': {
        const f = node;
        // Before a numerator in hidden brackets: the caret is left of the fraction.
        const before = f.num?.hide ? gap(f.num.open) : '';
        const numEnd = f.num?.hide ? f.num.close : f.bar;
        const num = f.num ? box(f.num, f.num.start) + gap(f.bar) : empty(gap(f.bar));
        return `${before}<span class="m-frac"><span class="m-n" data-i="${numEnd - 1}">${num}</span><span class="m-d" data-i="${f.bar}">${box(f.den, f.bar + 1)}</span></span>`;
      }
      case 'pow': return `${R(node.b)}${gap(node.at)}<sup class="m-sup" data-i="${node.at}">${box(node.e, node.at + 1)}</sup>`;
      case 'sqrt': return `${gap(node.at)}<span class="m-sqrt"><span class="m-rad" data-i="${node.at}">√</span><span class="m-under">${box(node.a, node.at + 1)}</span></span>`;
      case 'abs': return `${gap(node.open)}<span class="m-abs"><span class="m-bar" data-i="${node.open}">|</span>${gap(node.open + 1)}${seq(node.body)}${gap(node.close)}<span class="m-bar" data-i="${node.close}">|</span></span>`;
      default: return '';
    }
  }

  function group(g) {
    const end = g.close ?? g.end;
    const inner = () => {
      const s = gap(g.open + 1) + seq(g.body) + gap(end);
      return g.body.length ? s : empty(s);
    };
    if (g.hide) return inner();
    const c = chars[g.open];
    if (c === '√(') return `${gap(g.open)}<span class="m-sqrt"><span class="m-rad" data-i="${g.open}">√</span><span class="m-under">${inner()}</span></span>`;
    if (c === 'e^(') return `${gap(g.open)}<i class="m-var" data-i="${g.open}">e</i><sup class="m-sup" data-i="${g.open}">${inner()}</sup>`;
    let head = '';
    if (g.fn != null) for (let x = g.fn; x < g.open; x++) head += `${gap(x)}<span class="m-fn" data-i="${x}">${esc(chars[x])}</span>`;
    const unit = c === '[';
    const open = c.length > 1 ? `<span class="m-fn" data-i="${g.open}">${esc(CHUNK_SHOW[c] ?? c)}</span>` : `<span class="m-par" data-i="${g.open}">${unit ? '[' : '('}</span>`;
    const body = gap(g.open + 1) + seq(g.body) + gap(end);
    const shut = g.close != null ? `<span class="m-par" data-i="${g.close}">${unit ? ']' : ')'}</span>` : '';
    return unit ? `${gap(g.open)}<span class="m-unitgrp">${open}${body}${shut}</span>` : `${head}${gap(g.open)}${open}${body}${shut}`;
  }

  let out = seq(L.items) + gap(chars.length);
  if (caret >= 0 && caret <= chars.length && !drawn.has(caret)) out += CARET;
  return out;
}

// Step U6 (A2): several variables (∂ writes pd(f, x)), polar and spherical
// letters, the constants of differential equations, systems with « ou ».
KEYSETS.a2 = ['x', 'y', 'z', 'pd(', ',', 'r', 'φ', 'θ', 'λ', 'C', '_', ';', '=', '≤', '|', ' ou ', 'back'];
TAB_LABEL.a2 = 'xy ∂';
Object.assign(LABEL, { 'pd(': '∂( , x)' });

// Step U10 (V, C, F): parametrisations and boundaries (σ(r, φ), t ∈ [a ; b],
// Γ₁ : point), and transforms (ℱ, ℒ, the transform û of the unknown,
// Heaviside H, δ, the half-plane Re z > …; û, ŷ and f̂ of the transformed equations).
KEYSETS.vecto = ['(', ';', ')', 't', 'r', 'φ', 'θ', 'σ', 'γ', '∈', '[', ']', '×', '∧', 'Γ', '_', ':', 'point', ' et ', "s'annulent", 'back'];
TAB_LABEL.vecto = 'σ ∈ Γ';
KEYSETS.transf = ['ℱ(', 'ℒ(', 'α', 'z', 'û', 'ŷ', 'f̂', 'Y', 'U', 'H(', 'δ', '|', 'e^(', '√(2π)', ', Re z > ', 'back'];
TAB_LABEL.transf = 'ℱ ℒ';
Object.assign(LABEL, { ', Re z > ': 'Re z >', 'H(': 'H( )', 'ℱ(': 'ℱ( )', 'ℒ(': 'ℒ( )' });
// Residues and arcs (C, part b), distributions (F, part b).
KEYSETS.cres = ['z', 'R', 'w', 'θ', 'α', 'i', '|', 'e^(', 'o(', 'Im(', '(', ')', 'left', 'right', 'back'];
TAB_LABEL.cres = 'z R';
KEYSETS.distrib = ['⟨', ',', '⟩', 'φ', "'", 'δ', '_', 'T_', 'D', 'H(', 'int(', '∞', 'C', 'back'];
TAB_LABEL.distrib = '⟨T, φ⟩';
