// The terminal on screen, over a simulated shell (js/shell/sim.js): the
// lines already printed, the prompt and one line to type. Enter runs the
// line (or answers a program waiting at input()), ↑ ↓ walk the history,
// Tab completes, Ctrl+C stops a program. A row of keys does the same on a
// phone.
//
//   const term = terminalView(shell, { onRun(cmd, result) {} });
//   term.el, term.focus(), term.type('python3 jeu.py') (runs it), term.print(lines)

import { h } from './dom.js';
import { t } from '../i18n.js';

export function terminalView(shell, { onRun = null, keys = true } = {}) {
  const screen = h('div.term-screen');
  const promptEl = h('span.term-prompt');
  const input = h('input.term-input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': t('Ligne de commande') });
  const line = h('label.term-line', promptEl, input);
  const box = h('div.term', screen, line);
  let hist = -1;
  let pending = '';

  const add = (text, cls = '') => {
    const el = h(`div.term-out${cls ? `.${cls}` : ''}`);
    el.textContent = text === '' ? ' ' : text;
    screen.append(el);
  };
  const scroll = () => { box.scrollTop = box.scrollHeight; };
  const setPrompt = () => { promptEl.textContent = shell.waiting() ? pending : shell.prompt(); };
  const apply = (r) => {
    if (r.clear) screen.innerHTML = '';
    for (const l of r.out) add(l, /^(Traceback|\s+File |\w+Error:|bash:|\w+: impossible|python3: can't)/.test(l) ? 'err' : '');
    pending = r.waiting ? r.pending ?? '' : '';
    setPrompt();
    scroll();
  };
  const submit = (text) => {
    const was = shell.waiting();
    add(`${was ? pending : shell.prompt()}${text}`, was ? 'typed' : 'cmd');
    const r = was ? shell.feed(text) : shell.run(text);
    hist = -1;
    apply(r);
    onRun?.(text, r, was);
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); const v = input.value; input.value = ''; submit(v); return; }
    if (e.key === 'Tab') { e.preventDefault(); tab(); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); walk(1); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); walk(-1); return; }
    if (e.key === 'c' && e.ctrlKey) { e.preventDefault(); stop(); }
    e.stopPropagation();
  });
  const tab = () => {
    if (shell.waiting()) return;
    const r = shell.complete(input.value);
    input.value = r.line;
    if (r.options.length) { add(`${shell.prompt()}${r.line}`, 'cmd'); add(r.options.join('  ')); scroll(); }
  };
  const walk = (d) => {
    if (shell.waiting() || !shell.history.length) return;
    hist = Math.max(-1, Math.min(shell.history.length - 1, hist + d));
    input.value = hist < 0 ? '' : shell.history[shell.history.length - 1 - hist];
  };
  const stop = () => {
    add(`${shell.waiting() ? pending : shell.prompt()}${input.value}`, 'cmd');
    input.value = '';
    const r = shell.interrupt();
    apply(r);
    onRun?.('^C', r, true);
  };
  box.addEventListener('click', () => input.focus({ preventScroll: true }));
  const keyRow = keys ? h('div.term-keys',
    h('button.btn.small.ghost', { type: 'button', onclick: () => { walk(1); input.focus(); } }, '↑'),
    h('button.btn.small.ghost', { type: 'button', onclick: () => { tab(); input.focus(); } }, 'Tab ⇥'),
    h('button.btn.small.ghost', { type: 'button', onclick: () => { stop(); input.focus(); } }, 'Ctrl+C'),
    h('button.btn.small.secondary', { type: 'button', onclick: () => { const v = input.value; input.value = ''; submit(v); input.focus(); } }, '⏎')) : null;
  setPrompt();
  return {
    el: h('div.term-wrap', box, keyRow),
    focus: () => input.focus({ preventScroll: true }),
    type: (cmd) => submit(cmd),
    print: (lines) => { lines.forEach((l) => add(l)); scroll(); },
    clear: () => { screen.innerHTML = ''; },
    input,
  };
}
