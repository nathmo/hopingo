// Simplifying a fraction, guided step by step (item type « simplify »,
// model in js/math/simplify.js). The guidance fades with the stage
// (js/engine/guidance.js):
//   stage 1: the app suggests the divisor and says why (« 12 et 18 sont
//            pairs : divise par 2 »); the student writes the new fraction;
//            at the end the app says it is irreducible and why;
//   stage 2: the student chooses the divisor (a 💡 gives the suggestion),
//            then writes the fraction; at the end the app asks « peux-tu
//            encore simplifier ? » (oui / non);
//   stage 3: the student writes the fractions alone and says when it is
//            irreducible.
// Each box is checked as soon as the row is complete; a mistake is said at
// once, next to the row, and can be fixed. Mistakes are counted.

import { h, html, play } from './dom.js';
import { t } from '../i18n.js';
import { suggestDivisor, checkDivisor, checkStep, gcd } from '../math/simplify.js';
import { stageOf } from '../engine/guidance.js';

export const SIMPLIFY_STAGES = { normal: [1, 2, 3, 3, 3], extra: [1, 1, 2, 3, 3] };

const frac = (n, d) => `<span class="m"><span class="m-frac"><span class="m-n">${n}</span><span class="m-d">${d}</span></span></span>`;

export function mountSimplify(item, ctx, body, { wrongOutcome }) {
  const stage = item.stage ?? stageOf(item.level, SIMPLIFY_STAGES);
  const state = {
    cur: [item.a, item.b],
    done: [], // {from, to, k}
    boxes: { k: '', n: '', d: '' },
    focus: stage === 2 ? 'k' : 'n',
    k: null, // the divisor of the row (given at stage 1, chosen at stage 2)
    phase: 'row', // row | ask (stage 2: « encore ? ») | end
    slips: [], // rules (or null) of the mistakes
    msg: '', bad: '',
    hint: false,
  };

  const chainBox = h('div.sp-chain');
  const rowBox = h('div.sp-row');
  const say = h('p.sp-say');
  const tools = h('div.sp-tools');
  body.append(chainBox, rowBox, say, tools);

  const irreducible = () => gcd(...state.cur) === 1;

  function startRow() {
    state.boxes = { k: '', n: '', d: '' };
    state.bad = '';
    state.hint = false;
    if (irreducible()) {
      if (stage === 1) { state.phase = 'end'; state.msg = endText(); }
      else if (stage === 2) { state.phase = 'ask'; state.msg = ''; }
      else { state.phase = 'row'; state.msg = ''; }
    } else {
      state.phase = 'row';
      state.k = stage === 1 ? suggestDivisor(...state.cur).k : null;
      state.focus = stage === 2 ? 'k' : 'n';
      state.msg = '';
    }
    paint();
  }

  const endText = () => t('{f} : aucun nombre plus grand que 1 ne divise à la fois {n} et {d}. Elle est <b>irréductible</b> ✓', { f: frac(...state.cur), n: state.cur[0], d: state.cur[1] });

  // ---------- drawing ----------

  function boxEl(name, placeholder = '?') {
    const on = state.focus === name && state.phase === 'row';
    const v = state.boxes[name];
    return h(`span.sp-box${on ? '.on' : ''}${state.bad === name ? '.bad' : ''}${v ? '' : '.empty'}`, {
      onclick: () => { state.focus = name; play('tap'); paint(); },
    }, v || placeholder);
  }

  function paint() {
    chainBox.innerHTML = '';
    // The steps so far (none yet: the row below already shows the fraction).
    chainBox.hidden = !state.done.length;
    const parts = [frac(item.a, item.b)];
    for (const s of state.done) parts.push(` = ${frac(...s.to)}<small class="sp-by">÷ ${s.k}</small>`);
    chainBox.append(h('span', html(parts.join(''))));

    rowBox.innerHTML = '';
    if (state.phase === 'row') {
      const [a, b] = state.cur;
      const fracBoxes = h('span.m', h('span.m-frac', h('span.m-n', boxEl('n')), h('span.m-d', boxEl('d'))));
      if (stage === 1) {
        const s = suggestDivisor(a, b);
        rowBox.append(h('span', html(`${frac(a, b)} =`)), fracBoxes, h('small.sp-by', `÷ ${s.k}`));
        say.innerHTML = state.msg || t('{why} : divise le haut <b>et</b> le bas par <b>{k}</b>.', { why: cap(s.why), k: s.k });
      } else if (stage === 2) {
        rowBox.append(h('span', html(`${frac(a, b)} =`)), fracBoxes, h('small.sp-by', '÷ ', boxEl('k', '…')));
        const s = suggestDivisor(a, b);
        say.innerHTML = state.msg || (state.hint && s ? t('💡 {why} : essaie {k}.', { why: cap(s.why), k: s.k }) : state.k ? t('Divise le haut et le bas par {k}.', { k: state.k }) : t('Par quel nombre peux-tu diviser {a} <b>et</b> {b} ?', { a, b }));
      } else {
        rowBox.append(h('span', html(`${frac(a, b)} =`)), fracBoxes);
        say.innerHTML = state.msg || t('Divise le haut et le bas par un même nombre. Quand on ne peut plus, touche « C\'est irréductible ».');
      }
    } else if (state.phase === 'ask') {
      say.innerHTML = state.msg || t('Peux-tu encore simplifier {f} ?', { f: frac(...state.cur) });
    } else {
      say.innerHTML = state.msg;
    }
    say.className = `sp-say${state.bad ? ' bad' : ''}`;

    tools.innerHTML = '';
    if (state.phase === 'ask') {
      tools.append(
        h('button.btn.ghost', { type: 'button', onclick: () => answerMore(true) }, t('Oui')),
        h('button.btn.ghost', { type: 'button', onclick: () => answerMore(false) }, t('Non, c\'est irréductible')));
    } else if (state.phase === 'row' && stage === 2 && !state.k) {
      tools.append(h('button.btn.small.ghost', { type: 'button', onclick: () => { state.hint = true; paint(); } }, t('💡 Un nombre qui marche ?')));
    } else if (state.phase === 'row' && stage === 3) {
      tools.append(h('button.btn.ghost', { type: 'button', onclick: () => sayIrreducible() }, t('C\'est irréductible')));
    }
    ctx.ready(state.phase === 'end');
  }

  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // ---------- actions ----------

  function slip(rule, message, box) {
    state.slips.push(rule);
    state.msg = message;
    state.bad = box;
    play('bad');
    paint();
  }

  function typeDigit(d) {
    if (state.phase !== 'row') return;
    const f = state.focus;
    if (state.boxes[f].length >= 4) return;
    state.boxes[f] += d;
    state.bad = '';
    paint();
  }

  // Enter / OK: the box is done; check what can be checked.
  function next() {
    if (state.phase !== 'row') return;
    const [a, b] = state.cur;
    const { k, n, d } = state.boxes;
    if (state.focus === 'k') {
      if (!k) return;
      const c = checkDivisor(a, b, Number(k));
      if (!c.ok) { state.boxes.k = ''; slip(null, c.message, 'k'); return; }
      state.k = Number(k);
      state.msg = '';
      state.focus = 'n';
      paint();
      return;
    }
    if (state.focus === 'n') { if (n) { state.focus = 'd'; paint(); } return; }
    if (!n || !d) return;
    const c = checkStep(a, b, Number(n), Number(d), state.k);
    if (!c.ok) {
      slip(c.rule, c.message, Number(n) * state.k === a || (!state.k && Number(n) < a && a % Number(n) === 0) ? 'd' : 'n');
      return;
    }
    play('good');
    state.done.push({ from: [a, b], to: [Number(n), Number(d)], k: c.k });
    state.cur = [Number(n), Number(d)];
    startRow();
  }

  function back() {
    if (state.phase !== 'row') return;
    const f = state.focus;
    if (state.boxes[f]) state.boxes[f] = state.boxes[f].slice(0, -1);
    else if (f === 'd') state.focus = 'n';
    else if (f === 'n' && stage === 2 && !state.k) state.focus = 'k';
    state.bad = '';
    paint();
  }

  function answerMore(yes) {
    if (!yes) { play('good'); state.phase = 'end'; state.msg = endText(); paint(); return; }
    state.slips.push(null);
    state.msg = t('{n} et {d} n\'ont aucun diviseur commun à part 1 : on ne peut plus simplifier.', { n: state.cur[0], d: state.cur[1] });
    play('bad');
    state.phase = 'end';
    paint();
  }

  function sayIrreducible() {
    if (irreducible()) { play('good'); state.phase = 'end'; state.msg = endText(); paint(); return; }
    const s = suggestDivisor(...state.cur);
    slip(null, t('Pas encore : {why}, on peut diviser par {k}.', { why: s.why, k: s.k }), '');
  }

  // ---------- keypad ----------

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'back', '0', 'ok'];
  const LABEL = { back: '⌫', ok: t('OK ↵') };
  const pad = h('div.keypad.sp-keypad');
  for (const k of keys) pad.append(h(`button.key${/^\d$/.test(k) ? '' : '.key-fn'}`, { type: 'button', onclick: () => press(k) }, LABEL[k] ?? k));
  function press(k) {
    play('tap');
    if (/^\d$/.test(k)) typeDigit(k);
    else if (k === 'back') back();
    else if (k === 'ok') next();
  }

  startRow();

  return {
    footer: pad,
    onKey(e) {
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); press(e.key); return; }
      if (e.key === 'Backspace') { e.preventDefault(); press('back'); return; }
      if ((e.key === 'Tab' || e.key === 'ArrowDown' || e.key === '/') && state.phase === 'row') { e.preventDefault(); press('ok'); }
    },
    idleHint() {
      if (state.phase !== 'row') return false;
      const s = suggestDivisor(...state.cur);
      if (!s) return false;
      say.innerHTML = `<b>${t('💡 Un coup de pouce :')}</b> ${t('{why} : divise par {k}.', { why: cap(s.why), k: s.k })}`;
      return true;
    },
    check() {
      // Enter in a row confirms the box (the lesson sends Enter here).
      if (state.phase === 'row') { next(); return null; }
      if (state.phase !== 'end') return null;
      if (!state.slips.length) return { correct: true };
      const rule = state.slips.find((r) => r) ?? null;
      return wrongOutcome(item, { rules: rule ? [rule] : [], answerHtml: frac(...item.expectedPair), extra: `<p>${t('Tu es arrivé au bout, avec {n} erreur(s) en route : relis la correction.', { n: state.slips.length })}</p>` });
    },
  };
}
