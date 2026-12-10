// The conversion table on screen (item type « convtable », model in
// js/math/convtable.js).
//
// The student
//   1. fills the blank headers of the table (a list of unit names),
//   2. taps a cell and types the digits of the number, one per cell
//      (typing moves to the next cell; tapping a column's header lights the
//      column up),
//   3. places the comma: « , » puts it after the cell just filled (or after
//      the cell selected when it is filled), or tap « Virgule » then a cell,
//   4. moves the comma to the unit asked, fills the empty cells with zeros,
//      and reads the result, typed in the answer field below the table.
// Only the headers and the answer are judged; the table is the student's
// own working. A wrong answer shows the table filled the right way.

import { h, html, play } from './dom.js';
import { t } from '../i18n.js';
import { TABLES, LITRES, cellCount, place, read, toNumber } from '../math/convtable.js';

const COMMA_KEY = ',';

export function mountConvtable(item, ctx, body, { wrongOutcome }) {
  const T = TABLES[item.kind];
  const n = cellCount(item.kind);
  const start = item.prefill ? place(item.kind, item.from, item.x) : null;
  const state = {
    cells: start ? [...start.cells] : Array(n).fill(''),
    comma: start ? start.comma : null,
    active: start ? null : 0,
    focus: 'table', // table | answer
    answer: '',
    commaMode: false,
    column: null, // the unit lit up
    heads: T.units.map((u, i) => (item.blanks.includes(i) ? '' : u)),
  };

  const table = h('table.ct-table');
  const answerBox = h('div.ct-answer', { tabindex: 0, role: 'textbox', 'aria-label': t('Ta réponse') });
  answerBox.addEventListener('click', () => { state.focus = 'answer'; paint(); });
  const commaBtn = h('button.btn.small.ghost.ct-comma-btn', { type: 'button', onclick: () => { state.commaMode = !state.commaMode; state.focus = 'table'; paint(); } }, t('📍 Virgule'));
  const zerosBtn = h('button.btn.small.ghost', { type: 'button', onclick: () => fillZeros() }, t('0️⃣ Compléter par des zéros'));
  const clearBtn = h('button.btn.small.ghost', { type: 'button', onclick: () => clearTable() }, t('🧽 Effacer'));
  const help = h('p.hint-small.ct-help');

  body.append(
    h('div.ct-wrap', table),
    h('div.step-tools.ct-tools', commaBtn, zerosBtn, clearBtn),
    help,
    h('div.answer-row.ct-answer-row', h('span.ct-from', html(`${item.xText} ${item.from} =`)), answerBox, h('span.suffix', item.to)),
  );

  // ---------- drawing ----------

  function paint() {
    table.innerHTML = '';
    const head = h('tr.ct-head');
    T.units.forEach((u, i) => {
      const lit = state.column === i;
      if (item.blanks.includes(i)) {
        const sel = h('select.ct-select', { 'aria-label': t('Unité de la colonne {n}', { n: i + 1 }), onchange: (e) => { state.heads[i] = e.target.value; ctx.ready(ready()); } },
          h('option', { value: '' }, '?'), item.choices.map((c) => h('option', { value: c, selected: state.heads[i] === c }, c)));
        head.append(h(`th.ct-th.blank${lit ? '.lit' : ''}`, { colspan: T.sub }, sel));
      } else {
        head.append(h(`th.ct-th${lit ? '.lit' : ''}`, { colspan: T.sub, onclick: () => { state.column = state.column === i ? null : i; play('tap'); paint(); } }, u));
      }
    });
    table.append(head);
    if (item.kind === 'volume' && item.litres) {
      const row = h('tr.ct-litres');
      const at = Object.fromEntries(Object.entries(LITRES).map(([u, c]) => [c, u]));
      for (let c = 0; c < n; c++) row.append(h('td.ct-l', at[c] || ''));
      table.append(row);
    }
    const row = h('tr.ct-row');
    for (let c = 0; c < n; c++) {
      const group = Math.floor(c / T.sub);
      const cls = ['td.ct-cell'];
      if (c === state.active && state.focus === 'table') cls.push('active');
      if (state.column === group) cls.push('lit');
      if ((c + 1) % T.sub === 0) cls.push('unit-end');
      if (c === state.comma) cls.push('comma');
      const td = h(cls.join('.'), { 'data-c': c, onclick: () => tapCell(c) }, state.cells[c] || '');
      row.append(td);
    }
    table.append(row);
    answerBox.className = `ct-answer${state.focus === 'answer' ? ' focus' : ''}`;
    answerBox.innerHTML = state.answer ? `<span>${state.answer}</span><span class="caret"></span>` : `<span class="mi-ph">${t('lis le tableau')}</span>${state.focus === 'answer' ? '<span class="caret"></span>' : ''}`;
    commaBtn.classList.toggle('on', state.commaMode);
    help.textContent = state.commaMode
      ? t('Touche la case après laquelle va la virgule.')
      : state.focus === 'answer'
        ? t('Écris le nombre que tu lis dans le tableau, avec la virgule après la colonne de {u}.', { u: item.to })
        : t('Touche une case et tape les chiffres, un par case. Le chiffre des unités va dans la dernière case de son unité.');
    ctx.ready(ready());
  }

  const ready = () => state.answer.length > 0 && state.heads.every((x) => x);

  // ---------- actions ----------

  function tapCell(c) {
    state.focus = 'table';
    if (state.commaMode) {
      state.comma = state.comma === c ? null : c;
      state.commaMode = false;
    } else state.active = c;
    play('tap');
    paint();
  }

  function typeDigit(d) {
    if (state.focus === 'answer') { if (state.answer.length < 14) state.answer += d; paint(); return; }
    if (state.active == null) state.active = 0;
    state.cells[state.active] = d;
    if (state.active < n - 1) state.active += 1;
    paint();
  }

  function typeComma() {
    if (state.focus === 'answer') { if (!state.answer.includes(',')) state.answer += state.answer ? ',' : '0,'; paint(); return; }
    const a = state.active ?? 0;
    // After the cell just filled, or after the cell selected when it is filled.
    if (state.cells[a] !== '' ) state.comma = a;
    else if (a > 0 && state.cells[a - 1] !== '') state.comma = a - 1;
    else state.comma = a;
    paint();
  }

  function back() {
    if (state.focus === 'answer') { state.answer = state.answer.slice(0, -1); paint(); return; }
    let a = state.active ?? 0;
    if (state.cells[a] === '' && a > 0) a -= 1;
    state.cells[a] = '';
    state.active = a;
    paint();
  }

  function move(dir) {
    if (state.focus === 'answer') return;
    state.active = Math.max(0, Math.min(n - 1, (state.active ?? 0) + dir));
    paint();
  }

  // Zeros in the empty cells between the digits and the comma.
  function fillZeros() {
    const filled = state.cells.map((d, i) => (d !== '' ? i : -1)).filter((i) => i >= 0);
    if (!filled.length || state.comma == null) return;
    const from = Math.min(filled[0], state.comma);
    const to = Math.max(filled[filled.length - 1], state.comma);
    for (let i = from; i <= to; i++) if (state.cells[i] === '') state.cells[i] = '0';
    play('tap');
    paint();
  }

  function clearTable() {
    state.cells = Array(n).fill('');
    state.comma = null;
    state.active = 0;
    state.focus = 'table';
    paint();
  }

  // ---------- keypad ----------

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', COMMA_KEY, '0', 'back', 'left', 'answer', 'right'];
  const LABEL = { back: '⌫', left: '←', right: '→', answer: t('Réponse ↓') };
  const pad = h('div.keypad.ct-keypad');
  for (const k of keys) {
    pad.append(h(`button.key${/^\d$/.test(k) ? '' : '.key-fn'}`, { type: 'button', onclick: () => press(k) }, LABEL[k] ?? k));
  }
  function press(k) {
    play('tap');
    if (/^\d$/.test(k)) typeDigit(k);
    else if (k === COMMA_KEY) typeComma();
    else if (k === 'back') back();
    else if (k === 'left') move(-1);
    else if (k === 'right') move(1);
    else if (k === 'answer') { state.focus = state.focus === 'answer' ? 'table' : 'answer'; paint(); }
  }

  paint();

  return {
    footer: pad,
    onKey(e) {
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); press(e.key); return; }
      if (e.key === ',' || e.key === '.') { e.preventDefault(); press(COMMA_KEY); return; }
      if (e.key === 'Backspace') { e.preventDefault(); press('back'); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); press('left'); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); press('right'); return; }
      if (e.key === 'Tab') { e.preventDefault(); press('answer'); }
    },
    // Idle: what to do next, from where the student is.
    idleHint() {
      const filled = state.cells.some((d) => d !== '');
      let msg;
      if (state.heads.some((x) => !x)) msg = t('Complète d\'abord les en-têtes : les unités vont de la plus grande à la plus petite, de gauche à droite.');
      else if (!filled) msg = t('Écris {x} : le chiffre des unités dans la dernière case de la colonne {u}, les autres chiffres à côté.', { x: item.xText, u: item.from });
      else if (state.comma == null) msg = t('Place la virgule juste après la colonne de {u}.', { u: item.from });
      else msg = t('Déplace la virgule après la colonne de {u}, complète par des zéros, puis lis le nombre.', { u: item.to });
      help.innerHTML = `<b>${t('💡 Un coup de pouce :')}</b> ${msg}`;
      return true;
    },
    check() {
      if (!ready()) return null;
      const headsOk = state.heads.every((x, i) => x === T.units[i]);
      const v = toNumber(state.answer);
      const ok = Number.isFinite(v) && Math.abs(v - item.value) <= 1e-9 * Math.max(1, Math.abs(item.value));
      // Show the right headers, and lock the table.
      table.querySelectorAll('select').forEach((s) => { s.disabled = true; });
      if (ok && headsOk) return { correct: true };
      const trap = !ok ? item.traps.find((x) => Math.abs(x.value - v) <= 1e-9 * Math.max(1, Math.abs(x.value))) : null;
      const right = place(item.kind, item.to, item.expected);
      const correction = tableHtml(item, right ? right.cells : null, right ? right.comma : null);
      const extra = [
        !headsOk ? `<p>${t('Les colonnes, de gauche à droite : {list}.', { list: T.units.join(' · ') })}</p>` : '',
        `<div class="ct-wrap ct-correction">${correction}</div>`,
        `<p>${t('Tu as lu : {x} {u}.', { x: state.answer || '—', u: item.to })} ${read(state.cells, state.comma) ? t('Ton tableau se lit : {x} {u}.', { x: read(state.cells, state.comma), u: item.to }) : ''}</p>`,
      ].join('');
      return wrongOutcome(item, { rules: trap ? [trap.rule] : [], answerHtml: `${item.expected} ${item.to}`, extra });
    },
  };
}

// A filled table as markup (the correction).
export function tableHtml(item, cells, comma) {
  const T = TABLES[item.kind];
  const n = cellCount(item.kind);
  const head = T.units.map((u) => `<th class="ct-th" colspan="${T.sub}">${u}</th>`).join('');
  let lit = '';
  if (item.kind === 'volume' && item.litres) {
    const at = Object.fromEntries(Object.entries(LITRES).map(([u, c]) => [c, u]));
    lit = `<tr class="ct-litres">${Array.from({ length: n }, (_, c) => `<td class="ct-l">${at[c] || ''}</td>`).join('')}</tr>`;
  }
  // The digits of the number, with zeros up to the comma.
  const shown = cells ? [...cells] : Array(n).fill('');
  if (cells && comma != null) {
    const filled = shown.map((d, i) => (d !== '' ? i : -1)).filter((i) => i >= 0);
    const from = Math.min(filled[0], comma);
    const to = Math.max(filled[filled.length - 1], comma);
    for (let i = from; i <= to; i++) if (shown[i] === '') shown[i] = '0';
  }
  const row = shown.map((d, c) => `<td class="ct-cell${(c + 1) % T.sub === 0 ? ' unit-end' : ''}${c === comma ? ' comma' : ''}">${d}</td>`).join('');
  return `<table class="ct-table"><tr class="ct-head">${head}</tr>${lit}<tr class="ct-row">${row}</tr></table>`;
}
