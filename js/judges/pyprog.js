// Judges of the Python course (unit « python »).
//
// judgeOutput(item, text): a predicted output against the real one.
// judgeProgram(source, tests, {files}): a program written by the student.
//   A test is one of
//     {stdin: [lines], stdout: 'exact text'}     what print writes, line by line
//     {stdin: [lines], has: ['13', 'bravo']}     the output contains each, in order
//     {expr: 'double(4)', expect: '8'}           a function, after the program has run
//   The questions of input() are not part of the output (the student words
//   them freely). Texts are compared without regard for case, repeated
//   spaces or a final full stop.
//   → {ok, failed: {n, text, stdin, want, got}, error}

import { runProgram, runTests } from '../py/index.js';
import { t } from '../i18n.js';

export const cleanLines = (lines) => {
  const out = lines.map((l) => String(l).replace(/\s+/g, ' ').trim());
  while (out.length && out[out.length - 1] === '') out.pop();
  return out;
};
const loose = (s) => s.toLowerCase().replace(/[.!]+$/, '').replace(/\s*([,:;?!])\s*/g, '$1').trim();

// Same lines? (strict: exact after trimming; else loose)
export function sameOutput(got, want, { strict = false } = {}) {
  const a = cleanLines(got); const b = cleanLines(want);
  if (a.length !== b.length) return false;
  return a.every((l, i) => (strict ? l === b[i] : loose(l) === loose(b[i])));
}

export function judgeOutput(item, text) {
  const typed = String(text ?? '').replace(/\r/g, '').split('\n');
  return sameOutput(typed, item.expected, { strict: false });
}

const errText = (e, file = null) => (e.kind === 'limit' ? e.message : e.line ? t('Erreur ligne {line} : {message}', { line: e.line, message: e.message }) : t('Erreur : {message}', { message: e.message })) + (file ? ` (${file})` : '');

export function judgeProgram(source, tests, { files = {}, seed = 99 } = {}) {
  // A syntax error first: reported once, without any test.
  const first = runProgram(source, { stdin: tests.find((x) => x.stdin)?.stdin ?? [], files, seed, quiet: true, maxSteps: 200000 });
  if (!first.ok && first.error.kind === 'syntax') return { ok: false, error: first.error, failed: { n: 0, text: errText(first.error) } };
  for (let k = 0; k < tests.length; k++) {
    const test = tests[k];
    const n = k + 1;
    if (test.expr) {
      const r = runTests({ source, tests: [{ setup: test.setup, expr: test.expr, expect: test.expect }], maxSteps: 200000 });
      if (!r.ok) return { ok: false, error: r.error, failed: { n, text: (r.failed?.text || '').replace(/^Test 1/, t('Test {n}', { n })) } };
      continue;
    }
    const stdin = test.stdin || [];
    const r = runProgram(source, { stdin, files, seed: test.seed ?? seed, quiet: true, maxSteps: 200000 });
    const typed = stdin.length ? t('En tapant {list} au clavier : ', { list: stdin.map((x) => `« ${x} »`).join(', ') }) : '';
    if (!r.ok) {
      const text = r.error.kind === 'input' ? t('le programme demande plus de saisies que prévu (un input() en trop ?)') : errText(r.error);
      return { ok: false, error: r.error, failed: { n, stdin, text: `${t('Test {n}', { n })} — ${typed}${text}` } };
    }
    if (r.interp.stdinAt < stdin.length) return { ok: false, failed: { n, stdin, text: `${t('Test {n}', { n })} — ${typed}${t('le programme ne lit pas toutes les saisies (il manque un input() ?)')}` } };
    const got = cleanLines(r.output);
    let ok;
    let want;
    if (test.has) {
      let from = 0;
      const all = loose(got.join('\n'));
      ok = test.has.every((x) => { const i = all.indexOf(loose(String(x)), from); if (i < 0) return false; from = i + String(x).length; return true; });
      want = t('un affichage qui contient {list}', { list: test.has.map((x) => `« ${x} »`).join(', ') });
    } else {
      want = String(test.stdout).split('\n');
      ok = sameOutput(got, want);
      want = cleanLines(want).join(' ⏎ ');
    }
    if (!ok) return { ok: false, failed: { n, stdin, want, got, text: `${t('Test {n}', { n })} — ${typed}${t('le programme affiche {got}, attendu : {want}', { got: got.length ? `« ${got.join(' ⏎ ')} »` : t('rien'), want: test.has ? want : `« ${want} »` })}` } };
  }
  return { ok: true, failed: null, error: null };
}
