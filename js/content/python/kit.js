// The kinds of questions of the Python course, built from a program:
//   predict   what does it print? (choices: the outputs of typical
//             mistakes; or typed, item type « pyout »)
//   hole      a program with one ??? (choices or typed), judged on what
//             the completed program prints (item type « code »)
//   bug       tap the faulty line (item type « pyline »)
//   write     write the program (item type « pyprog »)
//   shell     reach a goal in the terminal (item type « shell »)
//   ask       a plain multiple choice
// The outputs are never written by hand: every program is run by the
// app's interpreter (js/py) when the item is made.

import { t } from '../../i18n.js';
import { mcqItem } from '../items.js';
import { runProgram } from '../../py/index.js';
import { codeHtml, screenHtml, escapeHtml } from '../../py/highlight.js';
import { errorClass, traceback, HOME } from '../../shell/sim.js';

export const NAMES = ['Léa', 'Noé', 'Mia', 'Tom', 'Zoé', 'Luca', 'Emma', 'Yanis', 'Lina', 'Hugo'];
export const pick = (rng, list) => list[rng.int(0, list.length - 1)];
const kbd = (stdin) => (stdin?.length ? `<p class="py-stdin">${t('Au clavier, on tape : {list}', { list: stdin.map((x) => `<kbd>${escapeHtml(String(x))}</kbd>`).join(` ${t('puis')} `) })}</p>` : '');
const filesHtml = (files) => Object.entries(files || {}).map(([n, src]) => `<div class="py-file-name">${n}</div>${codeHtml(src)}`).join('');

// What a program shows: its lines, or the error that stops it.
export function show(src, { stdin = [], files = {}, seed = 7 } = {}) {
  const r = runProgram(src, { stdin, files, seed, maxSteps: 50000 });
  if (r.ok) return { lines: r.output, error: null };
  if (r.error.kind === 'input') throw new Error(`program waits for input: ${src}`);
  return { lines: r.output, error: r.error, cls: errorClass(r.error) };
}
// The answer as an option: the screen, or « une erreur ».
const optionOf = (res) => {
  if (!res.error) return screenHtml(res.lines);
  const before = res.lines.length ? screenHtml(res.lines) : '';
  return `${before}<div class="py-err">${res.error.kind === 'limit' ? t('Le programme ne s\'arrête jamais.') : t('Une erreur : {cls}', { cls: res.cls })}</div>`;
};
const sameRes = (a, b) => a.lines.join('\n') === b.lines.join('\n') && (a.cls || '') === (b.cls || '') && !!a.error === !!b.error;

// spec: {src, stdin, files, wrong: [{src} | {lines} | {error: 'TypeError'}, each with rule?], why, hint, typed}
export function predict(skill, level, rng, spec) {
  const opts = { stdin: spec.stdin, files: spec.files };
  const right = show(spec.src, opts);
  const prompt0 = spec.ask || t('Qu\'affiche ce programme ?');
  const solution = [{ html: optionOf(right), note: spec.why || '' }];
  const key = `${spec.src}|${(spec.stdin || []).join(',')}`;
  const anim = { id: 'py-trace', src: spec.src, stdin: spec.stdin || [], files: spec.files || {} };
  if (spec.typed && !right.error) {
    return {
      skill, level, type: 'pyout', prompt: prompt0, source: spec.src, stdin: spec.stdin || [], files: spec.files || null,
      expected: right.lines, hint: spec.hint || null, baits: [], solution, anim,
      expectedSec: 30 + 8 * spec.src.split('\n').length, key: `${skill}:out:${key}`,
    };
  }
  const options = [{ html: optionOf(right), correct: true }];
  for (const w of spec.wrong || []) {
    const res = w.src ? show(w.src, opts) : w.error ? { lines: w.lines || [], error: { kind: w.error === 'limit' ? 'limit' : 'error' }, cls: w.error } : { lines: w.lines, error: null };
    if (options.length < 4 && !sameRes(res, right) && !options.some((o) => o.html === optionOf(res))) options.push({ html: optionOf(res), rule: w.rule || undefined });
  }
  // Always a way out: « an error », when the program has none.
  if (!right.error && options.length < 4 && !options.some((o) => /py-err/.test(o.html))) options.push({ html: `<div class="py-err">${t('Une erreur : le programme s\'arrête')}</div>` });
  if (options.length < 3) throw new Error(`predict: too few different answers for ${spec.src}`);
  const item = mcqItem(skill, level, `${prompt0}${filesHtml(spec.files)}${codeHtml(spec.src, { numbers: spec.src.split('\n').length > 3 })}${kbd(spec.stdin)}`, options, rng, {
    solution, key: `mcq:${key}`, expectedSec: 20 + 6 * spec.src.split('\n').length,
  });
  item.anim = anim;
  if (spec.hint) item.hint = spec.hint;
  return item;
}

// spec: {goal, source (one ???), answer, options: [wrong texts | {text, rule}], stdin, files, why, cases: [stdin…]}
export function hole(skill, level, rng, spec) {
  const filled = spec.source.replace('???', spec.answer);
  const cases = spec.cases || [spec.stdin || []];
  const tests = cases.map((stdin) => {
    const r = runProgram(filled, { stdin, files: spec.files || {}, seed: 99, quiet: true, maxSteps: 50000 });
    if (!r.ok) throw new Error(`hole: the reference fails (${r.error.text}) in ${filled}`);
    return { stdin, stdout: r.output.join('\n') };
  });
  const wrongs = (spec.options || []).map((o) => (typeof o === 'string' ? { text: o } : o));
  const choice = wrongs.length > 0 && level <= 3;
  const options = choice ? rng.shuffle([{ text: spec.answer, correct: true }, ...wrongs.map((w) => ({ text: w.text, correct: false, rule: w.rule }))]) : null;
  return {
    skill, level, type: 'code', lang: 'python',
    prompt: `${spec.goal} ${choice ? t('Choisis ce qui remplace ???.') : t('Écris ce qui remplace ???.')}${kbd(cases.length === 1 ? cases[0] : [])}`,
    source: spec.source, files: spec.files || null,
    holes: [{ answer: spec.answer, ...(options ? { options } : { traps: wrongs.filter((w) => w.rule) }) }],
    tests, baits: [...new Set(wrongs.map((w) => w.rule).filter(Boolean))],
    solution: [{ html: codeHtml(filled), note: spec.why || '' }],
    hint: spec.hint || null,
    expectedSec: 45, key: `${skill}:hole:${spec.source}:${spec.answer}`,
  };
}

// spec: {goal, src (the faulty program), line, why, fix (the right line), stdin, rule}
export function bug(skill, level, rng, spec) {
  const r = runProgram(spec.src, { stdin: spec.stdin || [], files: spec.files || {}, seed: 7, maxSteps: 50000 });
  const file = `${HOME}/programme.py`;
  const screen = r.ok ? r.output : [...r.output, ...(r.error.kind === 'limit' ? [t('… (le programme ne s\'arrête jamais)')] : traceback(r.error, file, spec.src))];
  // A traceback names its line: the student must read it. A wrong result does not.
  return {
    skill, level, type: 'pyline',
    prompt: `${spec.goal} ${t('Mais il y a une erreur : touche la ligne à corriger.')}${kbd(spec.stdin)}`,
    source: spec.src, line: spec.line, screen, rule: spec.rule || null, hint: spec.hint || null,
    baits: spec.rule ? [spec.rule] : [],
    solution: [{ html: codeHtml(spec.src.split('\n').map((l, i) => (i + 1 === spec.line ? spec.fix : l)).join('\n'), { numbers: true, mark: spec.line }), note: spec.why }],
    expectedSec: 40, key: `${skill}:bug:${spec.src}`,
  };
}

// spec: {task, starter, solution, tests: [{stdin, has | stdout} | {expr, expect}], files, file, hint}
export function write(skill, level, rng, spec) {
  return {
    skill, level, type: 'pyprog', prompt: spec.task, starter: spec.starter || '', file: spec.file || 'programme.py',
    files: spec.files || null, tests: spec.tests, solutionSource: spec.solution, hint: spec.hint || null,
    baits: [], solution: [{ html: codeHtml(spec.solution), note: spec.why || t('Une solution possible : la tienne peut être différente si elle passe les tests.') }],
    expectedSec: 240, key: `${skill}:write:${spec.task}`,
  };
}

// spec: {task, fs: {path: content | null for a folder}, cwd, goal, commands: [one solution], hint}
export function shell(skill, level, rng, spec) {
  return {
    skill, level, type: 'shell', prompt: spec.task, fs: spec.fs || {}, cwd: spec.cwd || null, goal: spec.goal, commands: spec.commands,
    hint: spec.hint || null, baits: [],
    solution: [{ html: screenHtml(spec.commands.map((c) => `$ ${c}`)), note: spec.why || '' }],
    expectedSec: 60, key: `${skill}:sh:${spec.task}`,
  };
}

// A plain question. wrongs: [text | [text, rule]]
export function ask(skill, level, rng, question, right, wrongs, why, key = null) {
  const options = [{ html: right, correct: true }, ...wrongs.map((w) => (Array.isArray(w) ? { html: w[0], rule: w[1] } : { html: w }))];
  return mcqItem(skill, level, question, options, rng, { solution: [{ html: right, note: why }], key: key || question, expectedSec: 20 });
}

export const code = (s) => `<code>${escapeHtml(s)}</code>`;
export { codeHtml, screenHtml, t };
