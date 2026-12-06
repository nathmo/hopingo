// The exercises of the Python course on screen.
//   pyout   predict what a program prints (typed, line by line)
//   pyline  tap the line that holds the bug
//   pyprog  write a program: an editor, « ▶ Lancer » runs it in a terminal
//           (keyboard input included), « Vérifier » runs the tests
//   shell   reach a goal in the simulated terminal
// Judges: js/judges/pyprog.js, js/shell/sim.js. The film of a program
// (scene « py-trace ») is in js/ui/anim-scenes-py.js.

import { h, html, play } from './dom.js';
import { t } from '../i18n.js';
import { codeHtml, highlightLine, screenHtml, escapeHtml } from '../py/highlight.js';
import { judgeOutput, judgeProgram } from '../judges/pyprog.js';
import { makeShell, checkGoal, HOME } from '../shell/sim.js';
import { terminalView } from './terminal.js';

const stdinNote = (stdin) => (stdin?.length ? h('p.py-stdin', html(t('Au clavier, on tape : {list}', { list: stdin.map((x) => `<kbd>${escapeHtml(String(x))}</kbd>`).join(` ${t('puis')} `) }))) : null);
const filesNote = (files) => Object.entries(files || {}).map(([name, src]) => h('details.py-file', { open: true }, h('summary', name), html(codeHtml(src))));

// ---------- predict the output ----------

export function mountPyout(item, ctx, body, { wrongOutcome }) {
  const area = h('textarea.py-answer', { rows: Math.min(8, Math.max(2, item.expected.length + 1)), autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', placeholder: t('ce que le terminal affiche, ligne par ligne'), 'aria-label': t('Ta réponse') });
  area.addEventListener('input', () => ctx.ready(area.value.trim().length > 0));
  area.addEventListener('keydown', (e) => e.stopPropagation());
  body.append(...filesNote(item.files), html(codeHtml(item.source, { numbers: item.source.split('\n').length > 3 })), stdinNote(item.stdin), h('div.py-screen-label', t('Le terminal affiche :')), area);
  ctx.ready(false);
  return {
    idleHint() {
      if (!item.hint) return false;
      body.append(h('p.note', html(`<b>${t('💡 Un coup de pouce :')}</b> ${item.hint}`)));
      return true;
    },
    check() {
      if (!area.value.trim()) return null;
      if (judgeOutput(item, area.value)) return { correct: true };
      return wrongOutcome(item, { rules: [], answerHtml: screenHtml(item.expected), extra: `<p>${t('Tu as écrit :')}</p>${screenHtml(area.value.split('\n'))}` });
    },
  };
}

// ---------- find the bug ----------

export function mountPyline(item, ctx, body, { wrongOutcome }) {
  let chosen = null;
  const lines = item.source.split('\n');
  const pre = h('pre.code-block.py.numbered.py-pick');
  const els = lines.map((l, i) => {
    const el = h('button.py-line.py-choice', { type: 'button', onclick: () => pick(i + 1) });
    el.innerHTML = `<span class="py-no">${i + 1}</span>${highlightLine(l) || ' '}`;
    if (!l.trim()) el.disabled = true;
    pre.append(el);
    return el;
  });
  const pick = (n) => { chosen = n; els.forEach((e, i) => e.classList.toggle('picked', i + 1 === n)); play('tap'); ctx.ready(true); };
  body.append(pre, item.screen ? h('div', h('div.py-screen-label', t('Le terminal affiche :')), html(screenHtml(item.screen))) : null);
  ctx.ready(false);
  return {
    idleHint() { body.append(h('p.note', html(`<b>${t('💡 Un coup de pouce :')}</b> ${item.hint || t('Lis le message d\'erreur : il donne le numéro de la ligne. Sinon, exécute le programme dans ta tête, ligne après ligne.')}`))); return true; },
    check() {
      if (chosen == null) return null;
      els.forEach((e, i) => { if (i + 1 === item.line) e.classList.add('right'); else if (i + 1 === chosen) e.classList.add('wrong'); });
      if (chosen === item.line) return { correct: true };
      return wrongOutcome(item, { rules: item.rule ? [item.rule] : [], answerHtml: t('ligne {n}', { n: item.line }) });
    },
  };
}

// ---------- a small code editor ----------

function editor(start) {
  const area = h('textarea.py-editor', { rows: Math.max(6, start.split('\n').length + 2), autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', wrap: 'off', 'aria-label': t('Ton programme') });
  area.value = start;
  const put = (text) => {
    const s = area.selectionStart; const e = area.selectionEnd;
    area.value = area.value.slice(0, s) + text + area.value.slice(e);
    area.selectionStart = area.selectionEnd = s + text.length;
    area.dispatchEvent(new Event('input'));
  };
  area.addEventListener('keydown', (e) => {
    e.stopPropagation();
    // Tab indents by four spaces; Enter keeps the indentation, one more after « : ».
    if (e.key === 'Tab') { e.preventDefault(); put('    '); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      const before = area.value.slice(0, area.selectionStart);
      const cur = before.slice(before.lastIndexOf('\n') + 1);
      const ind = /^ */.exec(cur)[0];
      put(`\n${ind}${/:\s*$/.test(cur) ? '    ' : ''}`);
      return;
    }
    if (e.key === 'Backspace' && area.selectionStart === area.selectionEnd) {
      const before = area.value.slice(0, area.selectionStart);
      const cur = before.slice(before.lastIndexOf('\n') + 1);
      if (cur.length && /^ +$/.test(cur) && cur.length % 4 === 0) { e.preventDefault(); area.selectionStart -= 4; put(''); }
    }
  });
  // Keys that a phone keyboard hides.
  const keys = h('div.py-keys', ['    ', ':', '(', ')', '"', '=', '==', '+', '[', ']', '#'].map((k) => h('button.key.py-key', { type: 'button', onclick: () => { area.focus(); put(k); } }, k === '    ' ? '⇥' : k)));
  return { area, keys, value: () => area.value.replace(/\t/g, '    ') };
}

// ---------- write a program ----------

export function mountPyprog(item, ctx, body, { wrongOutcome }) {
  const ed = editor(item.starter || '');
  const name = item.file || 'programme.py';
  const msg = h('div.step-feedback');
  let tries = 0;
  let term = null;
  const termBox = h('div.py-term');
  // « ▶ Lancer »: a terminal in the folder of the file, the command typed for you.
  const launch = () => {
    const sh = makeShell({ files: { ...Object.fromEntries(Object.entries(item.files || {}).map(([k, v]) => [`${HOME}/${k}`, v])), [`${HOME}/${name}`]: ed.value() } });
    term = terminalView(sh);
    termBox.innerHTML = '';
    termBox.append(term.el);
    term.type(`python3 ${name}`);
    if (sh.waiting()) term.focus();
    play('tap');
  };
  const runBtn = h('button.btn.secondary', { type: 'button', onclick: launch }, t('▶ Lancer'));
  const giveUp = h('button.btn.small.ghost', { type: 'button', hidden: true, onclick: () => ctx.complete(wrongOutcome(item, { rules: [], answerHtml: codeHtml(item.solutionSource) })) }, t('Voir une solution'));
  body.append(...filesNote(item.files), h('div.py-editor-wrap', h('div.py-file-name', name), ed.area), ed.keys, h('div.row.wrap', runBtn, giveUp), termBox, msg);
  // « Vérifier » opens as soon as something is written (the lesson screen
  // closes it when the exercise is put in place).
  const open = () => ctx.ready(ed.area.value.trim().length > 0);
  ed.area.addEventListener('input', open);
  body.addEventListener('click', open);
  setTimeout(open, 100);
  return {
    idleHint() {
      if (!item.hint) return false;
      msg.className = 'step-feedback info';
      msg.innerHTML = `<b>${t('💡 Un coup de pouce :')}</b> ${item.hint}`;
      return true;
    },
    check() {
      const src = ed.value();
      if (!src.trim()) return { stayOpen: true, message: t('Écris d\'abord ton programme.') };
      const r = judgeProgram(src, item.tests, { files: item.files || {} });
      if (r.ok) return { correct: true, corrected: tries > 0 ? undefined : undefined };
      tries += 1;
      msg.className = 'step-feedback wrong';
      msg.innerHTML = `<p>${escapeHtml(r.failed.text)}</p><p class="muted">${t('Corrige ton programme, lance-le pour voir, puis vérifie encore.')}</p>`;
      if (tries >= 2) giveUp.hidden = false;
      play('bad');
      return { stayOpen: true, message: t('Pas encore : regarde le test qui échoue.') };
    },
  };
}

// ---------- the terminal ----------

export function mountShell(item, ctx, body, { wrongOutcome }) {
  const files = Object.fromEntries(Object.entries(item.fs || {}).map(([k, v]) => [k.startsWith('/') ? k : `${HOME}/${k}`, v]));
  const sh = makeShell({ files, cwd: item.cwd ? (item.cwd.startsWith('/') ? item.cwd : `${HOME}/${item.cwd}`.replace(/\/$/, '')) : HOME });
  const goals = h('ul.sh-goals');
  let fails = 0;
  const paint = () => {
    const res = checkGoal(sh, item.goal);
    goals.innerHTML = '';
    res.forEach((g) => goals.append(h(`li${g.ok ? '.ok' : ''}`, `${g.ok ? '✅' : '⬜'} ${g.text}`)));
    return res.every((g) => g.ok);
  };
  const term = terminalView(sh, { onRun: () => { ctx.ready(true); if (paint()) play('good'); } });
  const giveUp = h('button.btn.small.ghost', { type: 'button', hidden: true, onclick: () => ctx.complete(wrongOutcome(item, { rules: [], answerHtml: screenHtml(item.commands.flatMap((c) => { const [cmd, typed] = c.split(' <<< '); return [`$ ${cmd}`, ...(typed ? typed.split('|') : [])]; })) })) }, t('Voir les commandes'));
  body.append(h('div.sh-goal-title', t('Objectif :')), goals, term.el, h('div.row', giveUp));
  paint();
  // The lesson screen resets the button when the exercise is in place.
  setTimeout(() => { ctx.ready(true); term.focus(); }, 100);
  return {
    idleHint() { body.append(h('p.note', html(`<b>${t('💡 Un coup de pouce :')}</b> ${item.hint || t('Tape une commande puis Entrée. « ls » montre ce qu\'il y a ici, « pwd » dit où tu es, « help » liste les commandes.')}`))); return true; },
    check() {
      if (paint()) return { correct: true };
      fails += 1;
      if (fails >= 2) giveUp.hidden = false;
      return { stayOpen: true, message: t('L\'objectif n\'est pas encore atteint : regarde les cases à cocher.') };
    },
  };
}
