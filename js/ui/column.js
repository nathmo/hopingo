// Addition in columns on screen (item type « column », model in
// js/math/column.js).
//
// The numbers stand one under the other, units under units, commas under
// commas. The student types the result from the right, one digit per box;
// the small boxes above hold the carries. The guidance fades with the stage
// (js/engine/guidance.js):
//   stage 1: the column to do is lit, its sum is said (« 1 + 7 + 8 = ? »),
//            each digit is checked as soon as it is typed, and after a
//            column of 10 or more the caret goes to the carry box;
//   stage 2: the column is lit and each digit checked, nothing said;
//   stage 3: the bare grid, checked at the end.

import { h, play } from './dom.js';
import { t } from '../i18n.js';
import { addColumns, columnSum, columnName, diagnose, toText } from '../math/column.js';
import { stageOf } from '../engine/guidance.js';

export const COLUMN_STAGES = { normal: [1, 1, 2, 3, 3], extra: [1, 1, 1, 2, 2] };

export function mountColumn(item, ctx, body, { wrongOutcome }) {
  const A = addColumns(item.nums);
  const stage = item.stage ?? stageOf(item.level, COLUMN_STAGES);
  // One more box on the left than the numbers: the student decides whether
  // a last carry makes a new digit.
  const W = A.width + 1;
  const state = {
    res: Array(W).fill(''),
    carry: Array(W + 1).fill(''),
    at: { row: 'res', c: 0 },
    bad: new Set(), // result columns typed wrong (stages 1–2)
    slips: [], // the wrong digits typed, for the mistake log
  };

  const grid = h('div.col-grid', { style: { '--cols': String(W + 1) } });
  const help = h('p.hint-small.col-help');
  body.append(h('div.col-wrap', grid), help);

  // ---------- drawing ----------

  // Column c (from the right) is grid column W - c + 1 (the first grid
  // column holds the « + »).
  const gc = (c) => W - c + 1;
  // A cell of column c; « .comma » on the units column draws the comma after it.
  // Rows: 1 the carries, then the numbers, the bar, the result.
  const cell = (cls, c, text, extra = {}, row = 1) => h(`div.${cls}`, { style: { 'grid-column': String(gc(c)), 'grid-row': String(row) }, ...extra }, text);
  const R = { carry: 1, num: (r) => 2 + r, bar: 2 + A.rows.length, res: 3 + A.rows.length };

  function paint() {
    grid.innerHTML = '';
    const lit = stage <= 2 ? state.at.c : null;
    // Carries.
    const crow = h('div.col-row.col-carries');
    for (let c = 1; c < W; c++) {
      const on = state.at.row === 'carry' && state.at.c === c;
      crow.append(cell(`col-carry${on ? '.on' : ''}${state.carry[c] ? '.filled' : ''}`, c, state.carry[c], { onclick: () => go('carry', c) }, R.carry));
    }
    grid.append(crow);
    // The numbers.
    A.rows.forEach((row, r) => {
      const line = h(`div.col-row.col-num${r === A.rows.length - 1 ? '.last' : ''}`);
      if (r === A.rows.length - 1) line.append(h('div.col-op', { style: { 'grid-column': '1', 'grid-row': String(R.num(r)) } }, '+'));
      for (let c = 0; c < A.width; c++) {
        line.append(cell(`col-d${lit === c ? '.lit' : ''}${c === A.decimals && A.decimals ? '.comma' : ''}`, c, row[c], {}, R.num(r)));
      }
      grid.append(line);
    });
    grid.append(h('div.col-bar', { style: { 'grid-column': `1 / ${W + 2}`, 'grid-row': String(R.bar) } }));
    // The result.
    const rrow = h('div.col-row.col-result');
    for (let c = 0; c < W; c++) {
      const on = state.at.row === 'res' && state.at.c === c;
      const cls = ['col-res'];
      if (on) cls.push('on');
      if (lit === c) cls.push('lit');
      if (state.bad.has(c)) cls.push('bad');
      if (c === A.decimals && A.decimals) cls.push('comma');
      if (c === A.width) cls.push('extra');
      rrow.append(cell(cls.join('.'), c, state.res[c], { onclick: () => go('res', c) }, R.res));
    }
    grid.append(rrow);
    say();
    ctx.ready(ready());
  }

  // What to do now (stages 1–2 say it; stage 3 only after a long pause).
  function say(force = false) {
    const c = state.at.c;
    if (stage === 3 && !force) { help.textContent = t('Commence par la droite. Une retenue va dans la petite case au-dessus de la colonne suivante.'); return; }
    if (state.at.row === 'carry') {
      const p = columnSum(item.nums, c - 1);
      help.innerHTML = stage === 1 && p.sum >= 10
        ? t('{terms} = {sum} : le {d} est en bas. La dizaine, <b>{r}</b>, est la retenue : écris-la dans la petite case au-dessus des {name}.', { terms: p.terms.join(' + '), sum: p.sum, d: p.digit, r: p.carryOut, name: `<b>${t(columnName(c, A.decimals))}</b>` })
        : t('La retenue de la colonne des {name} : écris-la dans la petite case au-dessus.', { name: `<b>${t(columnName(c - 1, A.decimals))}</b>` });
      return;
    }
    if (c >= A.width) {
      help.innerHTML = A.carries[c] || state.carry[c]
        ? t('Il reste la retenue : écris-la tout à gauche du résultat.')
        : t('Plus de chiffres à additionner : vérifie ton résultat.');
      return;
    }
    const s = columnSum(item.nums, c);
    const name = `<b>${t(columnName(c, A.decimals))}</b>`;
    if (stage === 1 || force) {
      // The sum to do, not its result: the student computes it. Over 10,
      // the box takes the units digit only (the carry comes next).
      const terms = s.terms.join(' + ');
      help.innerHTML = `${t('Colonne des {name} : {terms} = ?', { name, terms })} <span class="muted">${t('S\'il y a 10 ou plus, écris seulement le chiffre des unités.')}</span>`;
    } else help.innerHTML = t('Colonne des {name}.', { name });
  }

  const ready = () => state.res.slice(0, A.width).every((d) => d !== '');

  // ---------- actions ----------

  function go(row, c) {
    if (row === 'carry' && (c < 1 || c >= W)) return;
    state.at = { row, c: Math.max(0, Math.min(W - 1, c)) };
    play('tap');
    paint();
  }

  function typeDigit(d) {
    const { row, c } = state.at;
    if (row === 'carry') {
      state.carry[c] = d;
      state.at = { row: 'res', c };
      paint();
      return;
    }
    state.res[c] = d;
    // Stages 1–2: each digit checked at once.
    if (stage <= 2) {
      const want = c < A.resultWidth ? A.digits[c] : null;
      if (want == null ? d !== '0' : Number(d) !== want) {
        state.bad.add(c);
        state.slips.push(c);
        play('bad');
        paint();
        const s = columnSum(item.nums, c);
        if (c < A.width) {
          help.innerHTML = `<b>${t('Pas tout à fait.')}</b> ${s.carryIn ? t('N\'oublie pas la retenue : {terms} = {sum}.', { terms: s.terms.join(' + '), sum: s.sum }) : t('Recompte : {terms} = {sum}.', { terms: s.terms.join(' + '), sum: s.sum })}`;
        }
        return;
      }
      state.bad.delete(c);
      // A carry to write: the caret goes to its box (stage 1).
      const out = A.carries[c + 1];
      if (stage === 1 && out && c + 1 < W && !state.carry[c + 1]) { state.at = { row: 'carry', c: c + 1 }; paint(); return; }
    }
    if (c + 1 < W) state.at = { row: 'res', c: c + 1 };
    paint();
  }

  function back() {
    const { row, c } = state.at;
    if (row === 'carry') { state.carry[c] = ''; paint(); return; }
    if (state.res[c] === '' && c > 0) state.at = { row: 'res', c: c - 1 };
    state.res[state.at.c] = '';
    state.bad.delete(state.at.c);
    paint();
  }

  function move(dir) {
    // ← goes left in the grid: to the next column (from the right).
    const { row, c } = state.at;
    go(row, c + (dir < 0 ? 1 : -1));
  }

  // ---------- keypad ----------

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'carry', '0', 'back', 'left', 'right'];
  const LABEL = { back: '⌫', left: '←', right: '→', carry: t('Retenue ↑') };
  const pad = h('div.keypad.col-keypad');
  for (const k of keys) pad.append(h(`button.key${/^\d$/.test(k) ? '' : '.key-fn'}`, { type: 'button', onclick: () => press(k) }, LABEL[k] ?? k));
  function press(k) {
    play('tap');
    if (/^\d$/.test(k)) typeDigit(k);
    else if (k === 'back') back();
    else if (k === 'left') move(-1);
    else if (k === 'right') move(1);
    else if (k === 'carry') {
      const c = state.at.row === 'res' ? state.at.c + 1 : state.at.c - 1;
      if (state.at.row === 'res') go('carry', Math.min(W - 1, c)); else go('res', state.at.c);
    }
  }

  paint();

  return {
    footer: pad,
    onKey(e) {
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); press(e.key); return; }
      if (e.key === 'Backspace') { e.preventDefault(); press('back'); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); press('left'); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); press('right'); return; }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'r') { e.preventDefault(); press('carry'); }
    },
    idleHint() { say(true); help.innerHTML = `<b>${t('💡 Un coup de pouce :')}</b> ${help.innerHTML}`; return true; },
    check() {
      if (!ready()) return null;
      const typed = state.res.map((d) => d);
      const got = toText(typed.map((d) => Number(d || 0)), A.decimals);
      const ok = got === A.total;
      // Stages 1–2: a digit typed wrong then fixed is still a slip of the
      // carry when that is what it was.
      const slipRule = state.slips.some((c) => A.carries[c]) ? 'col_forget_carry' : null;
      if (ok && !state.slips.length) return { correct: true };
      const d = ok ? null : diagnose(item.nums, typed);
      const rule = d?.rule ?? slipRule;
      return wrongOutcome(item, {
        rules: rule ? [rule] : [],
        answerHtml: A.total,
        extra: `<div class="col-wrap col-correction">${gridHtml(item.nums)}</div>${ok ? `<p>${t('Ton résultat est juste, mais tu t\'es trompé en route : relis la correction.')}</p>` : ''}`,
      });
    },
  };
}

// The addition done, as markup (the correction): carries, numbers, result.
export function gridHtml(nums) {
  const A = addColumns(nums);
  const W = A.resultWidth;
  const at = (c, row) => `style="grid-column:${W - c + 1};grid-row:${row}"`;
  const NR = A.rows.length;
  const comma = (c) => (A.decimals && c === A.decimals ? ' comma' : '');
  let out = `<div class="col-grid" style="--cols:${W + 1}">`;
  out += `<div class="col-row col-carries">${A.carries.map((k, c) => (c && k ? `<div class="col-carry filled" ${at(c, 1)}>${k}</div>` : '')).join('')}</div>`;
  A.rows.forEach((row, r) => {
    out += `<div class="col-row col-num${r === NR - 1 ? ' last' : ''}">${r === NR - 1 ? `<div class="col-op" style="grid-column:1;grid-row:${2 + r}">+</div>` : ''}${row.map((d, c) => `<div class="col-d${comma(c)}" ${at(c, 2 + r)}>${d}</div>`).join('')}</div>`;
  });
  out += `<div class="col-bar" style="grid-column:1 / ${W + 2};grid-row:${2 + NR}"></div>`;
  out += `<div class="col-row col-result">${A.digits.map((d, c) => `<div class="col-res${comma(c)}" ${at(c, 3 + NR)}>${d}</div>`).join('')}</div></div>`;
  return out;
}

