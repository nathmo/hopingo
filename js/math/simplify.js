// Simplifying a fraction step by step, for the guided exercise (item
// « simplify », js/ui/simplify.js): which number divides both, why, and
// whether a step is right.

import { t } from '../i18n.js';

export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const digitSum = (n) => String(n).split('').reduce((s, d) => s + Number(d), 0);

// The divisor a student would see first, with the reason a student can
// check: {k, why}. Both end in 0 → 10; both even → 2; digit sums in the
// table of 3 → 3; both end in 0 or 5 → 5; else the table they share.
export function suggestDivisor(a, b) {
  if (gcd(a, b) === 1) return null;
  if (a % 10 === 0 && b % 10 === 0) return { k: 10, why: t('{a} et {b} finissent tous les deux par 0', { a, b }) };
  if (a % 2 === 0 && b % 2 === 0) return { k: 2, why: t('{a} et {b} sont tous les deux pairs', { a, b }) };
  if (a % 3 === 0 && b % 3 === 0) {
    return { k: 3, why: t('la somme des chiffres de {a} ({sa}) et celle de {b} ({sb}) sont dans la table de 3', { a, b, sa: digitSum(a), sb: digitSum(b) }) };
  }
  if (a % 5 === 0 && b % 5 === 0) return { k: 5, why: t('{a} et {b} finissent par 0 ou par 5', { a, b }) };
  for (let k = 7; k <= Math.min(a, b); k++) {
    if (a % k === 0 && b % k === 0) return { k, why: t('{a} et {b} sont tous les deux dans la table de {k}', { a, b, k }) };
  }
  return null;
}

// A divisor chosen by the student: → {ok} or {ok: false, message}.
export function checkDivisor(a, b, k) {
  if (!Number.isInteger(k) || k < 2) return { ok: false, message: t('Diviser par 1 ne change rien : cherche un nombre plus grand que 1.') };
  const bad = [a, b].find((x) => x % k !== 0);
  if (bad != null) return { ok: false, message: t('{x} ÷ {k} ne tombe pas juste : {k} ne divise pas {x}.', { x: bad, k }) };
  return { ok: true };
}

// One step a/b = n/d (divided by k when the divisor is known): →
// {ok, k} or {ok: false, rule, message}.
export function checkStep(a, b, n, d, k = null) {
  if (k) {
    if (n === a / k && d === b / k) return { ok: true, k };
    if (n === a - k && d === b - k) return { ok: false, rule: 'simplify_subtract', message: t('On ne soustrait pas : on <b>divise</b> {a} et {b} par {k}.', { a, b, k }) };
    if ((n === a / k && d === b) || (n === a && d === b / k)) return { ok: false, rule: 'simplify_one_part', message: t('Divise les <b>deux</b> nombres par {k} : en haut et en bas.', { k }) };
    if (n !== a / k) return { ok: false, rule: null, message: t('{a} ÷ {k} = ?', { a, k }) };
    return { ok: false, rule: null, message: t('{b} ÷ {k} = ?', { b, k }) };
  }
  // No divisor given: the same fraction, smaller, by a whole factor.
  if (n > 0 && d > 0 && a * d === b * n && n < a && a % n === 0) return { ok: true, k: a / n };
  if (a - n === b - d && n < a) return { ok: false, rule: 'simplify_subtract', message: t('On ne soustrait pas : on <b>divise</b> le haut et le bas par le même nombre.') };
  if ((d === b && n < a) || (n === a && d < b)) return { ok: false, rule: 'simplify_one_part', message: t('Divise les <b>deux</b> nombres, en haut et en bas.') };
  return { ok: false, rule: null, message: t('{n}/{d} n\'est pas égale à {a}/{b} : divise le haut et le bas par le même nombre.', { n, d, a, b }) };
}

// The steps a student is led through: the suggested divisors one by one.
export function chain(a, b) {
  const out = [];
  let [x, y] = [a, b];
  for (let s = suggestDivisor(x, y); s; s = suggestDivisor(x, y)) {
    out.push({ from: [x, y], k: s.k, to: [x / s.k, y / s.k] });
    [x, y] = [x / s.k, y / s.k];
  }
  return out;
}
