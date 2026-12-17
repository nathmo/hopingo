// Exercise components. Each mount returns a controller:
//   el        the exercise body
//   footer    optional element for the bottom area (keypad...)
//   check()   for simple types: returns an outcome, or {stayOpen, message}
//   ownFlow   true if the exercise decides itself when it is finished,
//             by calling ctx.complete(outcome)
//   onKey(e)  keyboard handler
// Outcome: {correct, rules, ambiguous, ops, answerHtml, explainHtml}

import { h, html, play } from './dom.js';
import { t, tn } from '../i18n.js';
import { MathInput, tabsOf } from './keypad.js';
import { keysForItem, SCRATCH } from './keys-needed.js';
import { figure, shadeFigure, numberLine } from './figures.js';
import { Q } from '../math/rational.js';
import {
  parse, evaluate, render, renderText, tidy, getAt, replaceAt, isLiteral, isIrreducible,
  parsePath, lit, print, walk, tryEvaluate, nextOperationPath, isComputable,
} from '../math/expr.js';
import { solve, nextStep } from '../math/solver.js';
import { diagnose } from '../math/diagnose.js';
import { judgeAnswer, judgeLine, performedOps } from '../math/judge.js';
import { RULE_BY_ID, FAMILIES } from '../math/malrules.js';
import { CHECKERS } from '../math/checkers.js';
import { graphSvg } from '../math/graph.js';
import { parseAlg, algHtml, printAlg } from '../math/algebra.js';
import { judgeEquationLine, nextMove, solveLines, isolatedValue } from '../math/equations.js';
import { mountLines } from './lines.js';
import { mountSteps } from './draft.js';
import { mountTokens } from './tokens.js';
import { mountTf } from './tf.js';
import { mountBlocks } from './blocks.js';
import { mountTable } from './table-input.js';
import { mountMatrix, mountExample } from './matrix-items.js';
import { mountPlot } from './plot.js';
import { mountProblem } from './problem.js';
import { mountDomain } from './domain.js';
import { mountCode } from './code-input.js';
import { mountReadtable } from './readtable.js';
import { mountRecipe } from './recipe.js';
import { physTabs } from './phys-keys.js';
import { toAnswerText, canWrite } from '../physics/written.js';
import { mountConvtable } from './convtable.js';
import { mountColumn } from './column.js';
import { mountSimplify } from './simplify.js';
import { extraHelp } from '../engine/guidance.js';
import { mountTyping } from './typing-item.js';
import { mountPyout, mountPyline, mountPyprog, mountShell } from './py-items.js';
import './anim-scenes.js';

const M = (s) => `<span class="m">${renderText(s)}</span>`;

// Explanation of a recognised mistake, using the student's own numbers.
// Without a diagnosis (a trap recognised from the final answer only), the
// rule explains itself in general terms, or shows its typical example.
export function explainRule(ruleId, diag) {
  const r = RULE_BY_ID[ruleId];
  if (!r) return '';
  let body = '';
  try {
    // University traps explain themselves with the student's line (diag.ctx).
    if (r.transform) body = r.explain(diag?.ctx ?? {});
    else body = r.op && diag?.A ? r.explain(diag.A, diag.B, diag.op) : r.explain();
  } catch { body = ''; }
  if (!body) body = `${t('Erreur typique : <b>{wrong}</b> ✗ — juste : {right}.', { wrong: r.example[0], right: r.example[1] })} ${FAMILIES[r.family]?.hint ?? ''}`;
  return `<div class="trap-explain"><div class="trap-tag">🪤 ${t('Piège : {name}', { name: r.name })}</div><p>${body}</p></div>`;
}

export function solutionHtml(solution) {
  if (!solution?.length) return '';
  // Always open: the correction is the point of a mistake, not an option.
  return `<div class="solution"><div class="sol-title">${t('La correction')}</div>${solution
    .map((l) => `<div class="sol-line">${l.html ?? M(l.math)}<span class="sol-note">${l.note || ''}</span></div>`).join('')}</div>`;
}

function rulesFromDiag(diag) {
  return diag ? { rules: diag.rules, ambiguous: diag.ambiguous || 1 } : { rules: [], ambiguous: 1 };
}

function wrongOutcome(item, { rules = [], ambiguous = 1, diag = null, answerHtml, extra = '' } = {}) {
  const parts = [];
  if (rules.length) parts.push(explainRule(rules[rules.length - 1], diag));
  if (extra) parts.push(extra);
  parts.push(solutionHtml(item.solution));
  return { correct: false, rules, ambiguous, answerHtml, explainHtml: parts.join('') };
}

export function mountExercise(item, ctx) {
  // An item with a guided version, for a student with the extra help on
  // (Réglages, js/engine/guidance.js).
  if (item.guided && extraHelp()) item = item.guided;
  const body = h('div.exercise');
  body.appendChild(h('div.prompt', html(item.prompt)));
  if (item.figure && item.type !== 'shade') body.appendChild(figure(item.figure));
  const mount = MOUNTS[item.type];
  const ctrl = mount(item, ctx, body);
  return { el: body, ...ctrl };
}

const MOUNTS = {};

// Worked solutions line by line (university units, spec §6).
MOUNTS.lines = (item, ctx, body) => mountLines(item, ctx, body);
// Step U1: true/false with a counter-example, tokens, blocks, tables.
MOUNTS.tf = (item, ctx, body) => mountTf(item, ctx, body);
MOUNTS.tokens = (item, ctx, body) => mountTokens(item, ctx, body);
MOUNTS.blocks = (item, ctx, body) => mountBlocks(item, ctx, body);
MOUNTS.table = (item, ctx, body) => mountTable(item, ctx, body);
// Step U3: one answer in a grid, an example to give.
MOUNTS.matrix = (item, ctx, body) => mountMatrix(item, ctx, body);
MOUNTS.example = (item, ctx, body) => mountExample(item, ctx, body);
// Step U5: elements placed on the plane (conics).
MOUNTS.plot = (item, ctx, body) => mountPlot(item, ctx, body);
// Step U4: long problems in parts, each part drawn by its own mount.
MOUNTS.problem = (item, ctx, body) => mountProblem(item, ctx, body, (p, c, b) => MOUNTS[p.type](p, c, b));

// Step U6: the bounds of an integral.
MOUNTS.domain = (item, ctx, body) => mountDomain(item, ctx, body);

// Step U9: a Python program with holes, a table to read.
MOUNTS.code = (item, ctx, body) => mountCode(item, ctx, body);
MOUNTS.readtable = (item, ctx, body) => mountReadtable(item, ctx, body);
// Physics: the 6-step problem (js/ui/recipe.js).
MOUNTS.recipe = (item, ctx, body) => mountRecipe(item, ctx, body, { explainRule, solutionHtml });
// The conversion table of lengths, areas and volumes (js/ui/convtable.js).
// The Python course (js/ui/py-items.js): predict an output, find the bug,
// write a program, reach a goal in the terminal.
MOUNTS.pyout = (item, ctx, body) => mountPyout(item, ctx, body, { wrongOutcome });
MOUNTS.pyline = (item, ctx, body) => mountPyline(item, ctx, body, { wrongOutcome });
MOUNTS.pyprog = (item, ctx, body) => mountPyprog(item, ctx, body, { wrongOutcome });
MOUNTS.shell = (item, ctx, body) => mountShell(item, ctx, body, { wrongOutcome });
// The typing course: one line to type (js/ui/typing-item.js).
MOUNTS.typing = (item, ctx, body) => mountTyping(item, ctx, body);
MOUNTS.convtable = (item, ctx, body) => mountConvtable(item, ctx, body, { wrongOutcome });
// Simplifying a fraction, guided (js/ui/simplify.js).
MOUNTS.simplify = (item, ctx, body) => mountSimplify(item, ctx, body, { wrongOutcome });
// Addition in columns (js/ui/column.js).
MOUNTS.column = (item, ctx, body) => mountColumn(item, ctx, body, { wrongOutcome });

// ---------- multiple choice ----------

MOUNTS.mcq = (item, ctx, body) => {
  let chosen = null;
  const list = h(`div.choices${item.big ? '.big' : ''}`);
  item.options.forEach((o, i) => {
    // The wrapper keeps the spaces in mixed text and math ("seulement 8").
    const b = h('button.choice', { type: 'button', html: `<span class="choice-body">${o.html}</span>` }, h('span.choice-key', String(i + 1)));
    b.addEventListener('click', () => {
      list.querySelectorAll('.choice').forEach((x) => x.classList.remove('selected'));
      b.classList.add('selected');
      chosen = o;
      play('tap');
      ctx.ready(true);
    });
    list.appendChild(b);
  });
  body.appendChild(list);
  const right = item.options.find((o) => o.correct);
  return {
    check() {
      if (!chosen) return null;
      list.querySelectorAll('.choice').forEach((x, i) => {
        if (item.options[i].correct) x.classList.add('right');
        else if (item.options[i] === chosen) x.classList.add('wrong');
        x.disabled = true;
      });
      if (chosen.correct) return { correct: true };
      return wrongOutcome(item, { rules: chosen.rule ? [chosen.rule] : [], answerHtml: `<span class="choice-body">${right.html}</span>` });
    },
    onKey(e) {
      const n = Number(e.key);
      if (n >= 1 && n <= item.options.length) list.children[n - 1].click();
    },
  };
};

// ---------- typed answer ----------

// The student may write steps above the answer (« + Ajouter une étape »):
// checked against the previous line when the item has a `start`, else kept
// as brouillon (js/ui/draft.js). The answer is still judged here.
MOUNTS.answer = (item, ctx, body) => {
  let steps = null;
  const input = new MathInput({
    // The item's keypad, and a « + » tab with what the question uses.
    // A physics question with its data: letters, units, a full keyboard.
    keysets: canWrite(item) ? physTabs(item) : keysForItem(item),
    placeholder: t('Ta réponse'),
    onChange: (v) => ctx.ready(v.length > 0 || !!steps?.chain.lines.length),
    onEnter: () => ctx.submit(),
  });
  steps = mountSteps(item, input, { explain: explainRule, onLines: (n) => ctx.ready(n > 0 || input.value.length > 0) });
  body.append(...(steps.guide ? [steps.guide] : []), steps.history, h('div.answer-row', input.display, item.suffix ? h('span.suffix', item.suffix) : null), steps.tools, steps.feedback);
  // Checker answers (2^3×3, 6√2) are not a single number.
  const expected = item.checker ? null : evaluate(parse(item.expected));
  // A wrong answer also reports the traps named in the steps.
  const wrong = (opts) => {
    const own = opts.rules || [];
    return wrongOutcome(item, { ...opts, rules: [...steps.chain.rules.filter((r) => !own.includes(r)), ...own] });
  };
  return {
    footer: input.keypad(),
    onKey: (e) => {
      // Shift + Enter adds the line as a step.
      if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); steps.add(); return; }
      input.handleKey(e);
    },
    check() {
      // Guided physics: the steps come before the answer.
      const miss = steps.missingMessage();
      if (miss && (input.value || steps.lastText())) { input.flash(); return { stayOpen: true, message: miss }; }
      const r = checkValue();
      // Right in the end after a wrong step fixed on the way: a success
      // after correction, with the theory of the mistake (lesson.js).
      if (r?.correct && steps.chain.mistakes > 0) {
        const rules = steps.chain.rules;
        return { ...wrongOutcome(item, { rules, answerHtml: item.expectedHtml || (item.checker ? '' : M(item.expected)) }), correct: true, corrected: true };
      }
      return r;
    },
  };
  // The answer itself (the field, or the last step line).
  function checkValue() {
    let value = input.value || steps.lastText();
    if (!value) return null;
    // Physics: « m = 35 kg » or « 0,035 t » in the field is read in the
    // unit of the answer.
    if (item.checker === 'phys' && steps.chain.phys && /[^\d\s,.·×^()\-−]/.test(value)) {
      const a = toAnswerText(steps.chain.phys.pb, value);
      if (!a.text) { input.flash(); return { stayOpen: true, message: a.message }; }
      value = a.text;
    }
    // Answers that are not one number (2^3×3, 6√2) have their own checker.
    if (item.checker) {
      const r = CHECKERS[item.checker](item, value);
      if (r.kind === 'done') return { correct: true };
      if (r.kind === 'stay') { input.flash(); return { stayOpen: true, message: r.message }; }
      return wrong({ rules: r.rule ? [r.rule] : [], answerHtml: item.expectedHtml });
    }
    if (item.exact) {
      const node = parse(value.includes('/') ? value : `${value}/1`);
      const ok = node.t === 'frac' && node.n.v.n === item.exact[0] && node.d.v.n === item.exact[1];
      if (ok || (item.exact[1] === 1 && value === String(item.exact[0]))) return { correct: true };
    }
    const tree = item.tree ? parse(item.tree) : null;
    const r = judgeAnswer(expected, value, { form: item.form, tree });
    if (r.kind === 'parse' || r.kind === 'unfinished' || r.kind === 'form') {
      input.flash();
      return { stayOpen: true, message: r.message };
    }
    if (r.kind === 'simplify') return { stayOpen: true, message: t('C\'est juste ! Mais tu peux encore simplifier.') };
    if (r.kind === 'done' && !item.exact) return { correct: true };
    // Wrong: a known trap for this question, or a diagnosed mistake.
    const v = r.value ?? tryEvaluate(parse(value));
    const trap = v && item.traps.find((t) => evaluate(parse(t.value)).eq(v));
    if (trap) return wrong({ rules: [trap.rule], answerHtml: M(item.expected) });
    if (r.diag) return wrong({ ...rulesFromDiag(r.diag), diag: r.diag, answerHtml: M(item.expected) });
    return wrong({ answerHtml: M(item.exact ? `${item.exact[0]}/${item.exact[1]}` : item.expected) });
  }
};

// ---------- equations, line by line ----------
// Each line must keep the same solutions as the equation. At low levels the
// move to make is shown ("Soustrais 5 des deux côtés"); later it is only
// a hint. Finished when the unknown is alone: x = 5.

MOUNTS.eqlines = (item, ctx, body) => {
  const x = item.unknown || 'x';
  const state = { mistakes: 0, rules: [], revealed: false, lockedUntil: 0 };
  let last = item.equation;
  const history = h('div.steps-history', h('div.step-line.first', html(algHtml(item.equation))));
  const move = h('div.step-label');
  const input = new MathInput({ keysets: keysForItem(item, 'algeq'), placeholder: t('écris l\'équation suivante'), onEnter: () => submit() });
  const row = h('div.step-line.current', h('span.eq', '⇔'), input.display);
  const feedback = h('div.step-feedback');
  let hintLevel = 0;
  const showMove = () => { move.textContent = item.showMoves ? (nextMove(parseAlg(last), x) || '') : ''; };
  const say = (msg, kind = 'info') => { feedback.className = `step-feedback ${kind}`; feedback.innerHTML = msg; };
  const tools = h('div.step-tools',
    h('button.btn.small.ghost', { type: 'button', onclick: () => input.set(last) }, t('⧉ Recopier la ligne')),
    h('button.btn.small.ghost', { type: 'button', onclick: () => hint() }, t('💡 Indice')));
  body.append(history, move, row, tools, feedback);
  showMove();
  const addLine = (src, cls, note = '') => {
    history.appendChild(h(`div.step-line.${cls}`, h('span.eq', '⇔'), html(algHtml(src)), note ? h('span.step-note', note) : null));
  };
  const finish = () => {
    const correct = state.mistakes === 0 && !state.revealed;
    // Wrong lines corrected by the student alone: right, with the theory.
    if (!correct && !state.revealed) {
      ctx.complete({ ...wrongOutcome(item, { rules: state.rules, answerHtml: algHtml(item.answer) }), correct: true, corrected: true });
      return;
    }
    ctx.complete(correct ? { correct: true } : {
      ...wrongOutcome(item, { rules: state.rules, answerHtml: algHtml(item.answer) }),
      softWrong: state.mistakes === 0,
    });
  };
  const hint = () => {
    const step = solveLines(last, x)[0];
    if (!step) return;
    if (hintLevel === 0) { hintLevel = 1; say(`<p><b>${t('Indice :')}</b> ${step.note}</p>`); return; }
    state.revealed = true;
    hintLevel = 0;
    last = step.math;
    addLine(step.math, 'shown', step.note);
    input.set('');
    showMove();
    say(t('<p>Voilà cette étape. À toi pour la suite !</p>'));
    if (isolatedValue(parseAlg(last), x)) finish();
  };
  const submit = () => {
    if (!input.value || Date.now() < state.lockedUntil) return;
    const r = judgeEquationLine(last, input.value, { x, original: item.equation });
    if (r.kind === 'parse' || r.kind === 'same') { input.flash(); say(`<p>${r.message}</p>`); return; }
    if (r.kind === 'wrong') {
      state.mistakes += 1;
      if (r.rule) state.rules.push(r.rule);
      play('bad');
      const why = r.rule ? explainRule(r.rule, null) : t('<p>Cette équation n\'a plus les mêmes solutions. Fais <b>la même opération des deux côtés</b>.</p>');
      say(why, 'bad');
      state.lockedUntil = Date.now() + 2500;
      return;
    }
    play('good');
    last = printAlg(r.node);
    addLine(last, 'ok');
    input.set('');
    feedback.className = 'step-feedback';
    feedback.innerHTML = '';
    hintLevel = 0;
    showMove();
    if (r.kind === 'done') finish();
  };
  return {
    ownFlow: true,
    footer: h('div.steps-footer', input.keypad(), h('button.btn.primary.wide', { onclick: submit }, t('Valider la ligne'))),
    onKey: (e) => { if (Date.now() >= state.lockedUntil) input.handleKey(e); },
    // Idle: the next move in words (as the first hint, without its cost).
    idleHint: () => {
      const step = solveLines(last, x)[0];
      if (!step) return false;
      say(`<p><b>${t('💡 Un coup de pouce :')}</b> ${step.note}</p><p class="muted">${t('Fais la même opération des deux côtés, puis écris la nouvelle équation.')}</p>`);
      return true;
    },
  };
};

// ---------- fast fact (times tables, mental arithmetic) ----------
// No "Vérifier": the answer is judged as soon as it has as many digits as
// the expected one (or on Enter). The lesson moves straight on when right.

// A computed fact (23², 47 + 38) can also be written in steps
// (« Écrire les étapes »: an `answer` item from item.start, each line
// checked, not timed) and has a hint with the pattern (item.hint).
MOUNTS.fact = (item, ctx, body) => {
  let done = false;
  let hints = 0;
  let sub = null;
  const finish = () => {
    if (done || sub || !input.value) return;
    done = true;
    const v = input.value;
    if (v === item.expected) {
      input.display.classList.add('good');
      ctx.complete({ correct: true, hintsUsed: hints });
      return;
    }
    input.display.classList.add('bad');
    const trap = item.traps.find((t) => t.value === v);
    const full = `${item.left}<span class="m"><span class="m-num">${item.expected}</span></span>${item.right}`;
    // The trap is explained with this question's numbers when possible.
    const rule = trap && RULE_BY_ID[trap.rule];
    // Some rules explain only with operands (explain(A, B)): without them, the name alone.
    let text = trap?.note || '';
    if (rule && !text) { try { text = rule.explain() || ''; } catch { text = ''; } }
    const why = rule ? `<div class="trap-explain"><div class="trap-tag">🪤 ${t('Piège : {name}', { name: rule.name })}</div>${text ? `<p>${text}</p>` : ''}</div>` : '';
    ctx.complete({
      correct: false,
      rules: trap ? [trap.rule] : [],
      ambiguous: 1,
      hintsUsed: hints,
      answerHtml: `<span class="fact-full">${full}</span>`,
      explainHtml: `${why}<div class="fact-strategy"><b>${t('💡 Astuce')}</b><p>${item.strategy}</p></div>`,
    });
  };
  const input = new MathInput({
    keys: 'int',
    onChange: (v) => { if (v.length >= item.expected.length) finish(); },
    onEnter: () => finish(),
  });
  body.appendChild(h('div.fact-q', html(item.left), input.display, html(item.right)));
  const footer = h('div.fact-footer', input.keypad());
  const hintBox = h('div.fact-hint');
  const hintBtn = item.hint ? h('button.btn.small.ghost', { type: 'button', onclick: () => showHint() }, t('💡 Astuce')) : null;
  const stepsBtn = item.start ? h('button.btn.small.secondary', { type: 'button', onclick: () => stepsMode() }, t('✏️ Écrire les étapes')) : null;
  if (hintBtn || stepsBtn) body.append(h('div.step-tools.fact-tools', stepsBtn, hintBtn), hintBox);
  function showHint() {
    if (hints || done) return;
    hints = 1;
    hintBox.innerHTML = `<div class="fact-strategy"><b>${t('💡 Astuce')}</b><p>${item.hint}</p></div>`;
    hintBtn.disabled = true;
  }
  // The same question, written line by line from item.start.
  const msg = h('div.inline-msg');
  let checkBtn = null;
  function stepsMode() {
    if (done || sub) return;
    stepsBtn.remove();
    input.display.replaceWith(h('span.fact-blank', '?'));
    const stepItem = {
      ...item, type: 'answer', prompt: '', start: { math: item.start }, keys: item.stepKeys || 'ops',
      form: 'any', exact: null, tree: null, checker: null, suffix: '', figure: null,
      solution: [], expectedHtml: `<span class="fact-full">${item.expected}</span>`,
    };
    const box = h('div.fact-steps');
    checkBtn = h('button.btn.primary.wide', { disabled: true, onclick: () => check() }, t('Vérifier'));
    sub = MOUNTS.answer(stepItem, { ready: (ok) => { checkBtn.disabled = !ok; }, submit: () => check() }, box);
    body.append(box, msg);
    footer.replaceChildren(sub.footer, checkBtn);
  }
  function check() {
    if (done) return;
    const o = sub.check();
    if (!o) return;
    if (o.stayOpen) { msg.textContent = o.message; return; }
    done = true;
    const strategy = `<div class="fact-strategy"><b>${t('💡 Astuce')}</b><p>${item.strategy}</p></div>`;
    ctx.complete({ ...o, untimed: true, hintsUsed: hints, explainHtml: o.correct && !o.corrected ? o.explainHtml : `${o.explainHtml || ''}${strategy}` });
  }
  return {
    ownFlow: true,
    footer,
    onKey: (e) => {
      if (done) return;
      if (sub) sub.onKey(e); else input.handleKey(e);
    },
    // Idle on a fact: its pattern, as the « Astuce » button gives it.
    idleHint: () => {
      if (done) return true;
      if (sub) return sub.idleHint?.() ?? false;
      if (item.hint && !hints) { showHint(); return true; }
      return false;
    },
  };
};

// ---------- shading ----------

MOUNTS.shade = (item, ctx, body) => {
  const fig = shadeFigure(item.figure, (n) => ctx.ready(n > 0));
  body.appendChild(fig.el);
  body.appendChild(h('p.hint-small', t('Touche les parts pour les colorier.')));
  return {
    check() {
      const n = fig.count();
      fig.el.classList.add('locked');
      if (n === item.target.count) return { correct: true };
      return wrongOutcome(item, {
        answerHtml: tn(item.target.count, '{n} part sur {total}', '{n} parts sur {total}', { total: item.figure.n }),
        extra: `<p>${tn(n, 'Tu as colorié {n} part sur {total}.', 'Tu as colorié {n} parts sur {total}.', { total: item.figure.n })}</p>`,
      });
    },
  };
};

// ---------- number line ----------

MOUNTS.numberline = (item, ctx, body) => {
  let picked = null;
  const line = numberLine(item.line, { onPick: (v) => { picked = v; play('tap'); ctx.ready(true); } });
  body.appendChild(line.el);
  body.appendChild(h('p.hint-small', t('Touche la droite pour placer le point.')));
  const target = evaluate(parse(item.target));
  return {
    check() {
      if (!picked) return null;
      line.el.classList.add('locked');
      if (picked.eq(target)) return { correct: true };
      const right = numberLine({ ...item.line, mark: [target.n, target.d] });
      // A point placed on the other side of zero: the sign was dropped.
      if (target.n < 0 && picked.eq(target.neg())) {
        return wrongOutcome(item, { rules: ['read_neg_as_pos'], answerHtml: M(item.target), extra: right.el.outerHTML });
      }
      right.el.classList.add('correction');
      return wrongOutcome(item, {
        answerHtml: M(item.target),
        extra: `<p>${t('Tu as placé {x}.', { x: M(picked.toString()) })}</p>${right.el.outerHTML}`,
      });
    },
  };
};

// ---------- point on a grid ----------

MOUNTS.graphpoint = (item, ctx, body) => {
  let picked = null;
  const box = h('div.graph-box.pickable', { html: graphSvg({ ...item.grid, picks: true }) });
  body.append(box, h('p.hint-small', t('Touche le point sur le quadrillage.')));
  box.querySelectorAll('.g-pick').forEach((c) => c.addEventListener('click', () => {
    box.querySelectorAll('.g-pick.on').forEach((o) => o.classList.remove('on'));
    c.classList.add('on');
    picked = [Number(c.dataset.x), Number(c.dataset.y)];
    play('tap');
    ctx.ready(true);
  }));
  const show = (v) => String(v).replace('-', '−');
  return {
    check() {
      if (!picked) return null;
      box.classList.add('locked');
      const [X, Y] = item.target;
      if (picked[0] === X && picked[1] === Y) return { correct: true };
      const swapped = picked[0] === Y && picked[1] === X;
      return wrongOutcome(item, {
        rules: swapped ? ['graph_xy_swap'] : [],
        answerHtml: `(${show(X)} ; ${show(Y)})`,
        extra: `<p>${t('Tu as placé {x}.', { x: `(${show(picked[0])} ; ${show(picked[1])})` })}</p><div class="graph-box">${graphSvg({ ...item.grid, points: [[X, Y, '✓']] })}</div>`,
      });
    },
  };
};

// ---------- matching pairs ----------

MOUNTS.match = (item, ctx, body) => {
  const n = item.pairs.length;
  const leftOrder = [...Array(n).keys()];
  const rightOrder = [...Array(n).keys()].sort(() => Math.random() - 0.5);
  let sel = null;
  let mistakes = 0;
  let matched = 0;
  const grid = h('div.match');
  const colL = h('div.match-col');
  const colR = h('div.match-col');
  const mk = (side, idx) => {
    const b = h('button.match-item', { type: 'button', html: item.pairs[idx][side] });
    b.dataset.idx = idx;
    b.dataset.side = side;
    b.addEventListener('click', () => {
      if (b.classList.contains('done')) return;
      if (!sel || sel.dataset.side === String(side)) {
        sel?.classList.remove('selected');
        sel = b;
        b.classList.add('selected');
        play('tap');
        return;
      }
      if (sel.dataset.idx === b.dataset.idx) {
        [sel, b].forEach((x) => { x.classList.remove('selected'); x.classList.add('done'); });
        play('good');
        matched++;
        sel = null;
        if (matched === n) {
          setTimeout(() => ctx.complete(mistakes === 0 ? { correct: true } : wrongOutcome(item, {
            extra: `<p>${tn(mistakes, '{n} erreur d\'association.', '{n} erreurs d\'association.')}</p>`,
          })), 350);
        }
      } else {
        mistakes++;
        play('bad');
        [sel, b].forEach((x) => { x.classList.add('miss'); setTimeout(() => x.classList.remove('miss', 'selected'), 450); });
        sel = null;
      }
    });
    return b;
  };
  leftOrder.forEach((i) => colL.appendChild(mk(0, i)));
  rightOrder.forEach((i) => colR.appendChild(mk(1, i)));
  grid.append(colL, colR);
  body.appendChild(grid);
  return { ownFlow: true };
};

// ---------- multi-step solving ----------

MOUNTS.steps = (item, ctx, body) => {
  const start = tidy(parse(item.expr));
  const state = { mistakes: 0, rules: [], ambiguous: 1, revealed: false, ops: [], diag: null };
  const history = h('div.steps-history');
  history.appendChild(h('div.step-line.first', html(`<span class="m">${render(start)}</span>`)));
  body.appendChild(history);
  const feedback = h('div.step-feedback');
  const finish = () => {
    const correct = state.mistakes === 0 && !state.revealed;
    // Wrong steps corrected by the student alone: right, with the theory.
    if (!correct && !state.revealed) {
      ctx.complete({
        ...wrongOutcome(item, { rules: state.rules, ambiguous: state.ambiguous, diag: state.diag, answerHtml: M(item.answer) }),
        correct: true, corrected: true, ops: state.ops,
      });
      return;
    }
    const outcome = correct
      ? { correct: true, ops: state.ops }
      : {
        ...wrongOutcome(item, { rules: state.rules, ambiguous: state.ambiguous, diag: state.diag, answerHtml: M(item.answer) }),
        ops: state.ops,
        softWrong: state.mistakes === 0, // only needed help
      };
    ctx.complete(outcome);
  };
  const noteMistake = (diag, fallback) => {
    state.mistakes += 1;
    if (diag) {
      state.rules.push(...diag.rules);
      state.ambiguous = Math.max(state.ambiguous, diag.ambiguous || 1);
      state.diag = diag;
    }
    play('bad');
    feedback.className = 'step-feedback bad';
    feedback.innerHTML = diag ? explainRule(diag.rules[diag.rules.length - 1], diag) : `<p>${fallback}</p>`;
    pauseForReading();
  };
  // A wrong step blocks the keypad for a moment so the explanation gets read.
  const pauseForReading = () => {
    const words = feedback.textContent.trim().split(/\s+/).length;
    const ms = Math.min(4500, Math.max(1800, words * 150));
    state.lockedUntil = Date.now() + ms;
    feedback.classList.remove('pop');
    void feedback.offsetWidth;
    feedback.classList.add('pop');
    feedback.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    state.footer?.classList.add('locked');
    state.footer?.style.setProperty('--wait', `${ms}ms`);
    setTimeout(() => { if (Date.now() >= state.lockedUntil) state.footer?.classList.remove('locked'); }, ms);
  };
  const locked = () => Date.now() < (state.lockedUntil || 0);
  const withFooter = (ctrl) => { state.footer = ctrl.footer; const k = ctrl.onKey; ctrl.onKey = (e) => { if (locked()) { e.preventDefault(); return; } k(e); }; return ctrl; };
  const say = (msg, kind = 'info') => {
    feedback.className = `step-feedback ${kind}`;
    feedback.innerHTML = msg;
  };
  const addLine = (node, cls = '', note = '') => {
    history.appendChild(h(`div.step-line${cls ? `.${cls}` : ''}`,
      h('span.eq', '='), html(`<span class="m">${render(node, { fresh: true })}</span>`), note ? h('span.step-note', note) : null));
    history.scrollTop = history.scrollHeight;
  };

  if (item.mode === 'guided') return guided();
  if (item.mode === 'tap') return tapMode();
  return free();

  // Guided: the canonical steps, with the new numbers left blank.
  function guided() {
    const lines = solve(start, item.solveOpts || undefined);
    let L = 0;
    let tries = 0;
    let active = 0;
    let blanks = [];
    let values = [];
    const cur = h('div.step-line.current');
    const label = h('div.step-label');
    // The blanks take one number each. To write a step in one's own way
    // (1/(3 + 4), a line of several operations), the same calculation goes
    // on in free lines from the last line written.
    const freeBtn = h('button.btn.small.ghost', { type: 'button', onclick: () => toFree() }, t('✏️ Écrire librement'));
    const tools = h('div.step-tools', freeBtn);
    body.append(cur, label, tools, feedback);
    const pad = new MathInput({ keys: item.signed ? 'rel' : 'int' });
    pad.press = (k) => {
      if (k === 'ok' || k === 'enter') { validate(); return; }
      if (k === 'back') values[active] = values[active].slice(0, -1);
      else if (k === '-') values[active] = values[active].startsWith('-') ? values[active].slice(1) : `-${values[active]}`;
      else if (/^[0-9]$/.test(k) && values[active].replace('-', '').length < 4) values[active] += k;
      play('tap');
      paint();
    };
    const filled = (v) => /\d/.test(v);
    const setup = () => {
      if (L >= lines.length) { cur.remove(); label.remove(); finish(); return; }
      const line = lines[L];
      blanks = [];
      let node = line.node;
      // A new negative number is one blank, sign included: the sign is part of the answer.
      const inSigned = (path) => blanks.some((b) => b.signed && path.length > b.path.length && b.path.every((k, i) => path[i] === k));
      walk(line.node, (n, path) => {
        if (blanks.length >= 4 || inSigned(path)) return;
        if (item.signed && n.t === 'neg' && n.e.t === 'num' && n.e.fresh) blanks.push({ path, expect: `-${n.e.s}`, signed: true });
        else if (n.t === 'num' && n.fresh) blanks.push({ path, expect: n.s });
      });
      if (!blanks.length) { addLine(line.node, '', line.label); L++; setup(); return; }
      blanks.forEach((b, i) => { node = replaceAt(node, b.path, { t: 'blank', id: i }); });
      values = blanks.map(() => '');
      active = 0;
      tries = 0;
      cur.innerHTML = `<span class="eq">=</span><span class="m">${render(node)}</span>`;
      cur.querySelectorAll('.m-blank').forEach((el) => el.addEventListener('click', () => { active = Number(el.dataset.blank); paint(); }));
      label.textContent = L === 0 ? t('Complète l\'étape.') : '';
      paint();
    };
    const paint = () => {
      cur.querySelectorAll('.m-blank').forEach((el) => {
        const i = Number(el.dataset.blank);
        el.textContent = values[i].replace('-', '−');
        el.classList.toggle('active', i === active);
        el.classList.remove('bad');
      });
      ctx.ready(values.every(filled));
    };
    const validate = () => {
      const empty = values.findIndex((v) => !filled(v));
      if (empty >= 0) { active = empty; paint(); return; }
      const line = lines[L];
      const prev = L === 0 ? start : lines[L - 1].node;
      const okAll = blanks.every((b, i) => Number(values[i]) === Number(b.expect));
      let node = line.node;
      blanks.forEach((b, i) => { node = replaceAt(node, b.path, lit(new Q(Number(values[i])))); });
      const v = tryEvaluate(node);
      const pv = evaluate(prev);
      if (okAll || (v && v.eq(pv) && L === lines.length - 1 && !item.requireIrreducible)) {
        play('good');
        state.ops.push(...performedOps(prev, line.node));
        feedback.className = 'step-feedback';
        feedback.innerHTML = '';
        addLine(line.node, 'ok', line.label);
        L++;
        setup();
        return;
      }
      tries++;
      const diag = v && !v.eq(pv) ? diagnose(prev, v) : null;
      // Without a recognised trap, say which operation this step does.
      const opPath = nextOperationPath(prev);
      const sub = opPath ? getAt(prev, opPath) : null;
      const what = sub ? t(sub === prev ? 'Calcule {x}.' : 'Calcule d\'abord {x}.', { x: `<span class="m">${render(sub)}</span>` }) : '';
      const note = line.label && line.label !== 'On calcule.' && line.label !== t('On calcule.') ? ` <b>${t('Indice :')}</b> ${line.label}` : '';
      noteMistake(diag, `${t('Pas tout à fait.')} ${what}${note || (what ? '' : ` ${t('Regarde bien l\'opération.')}`)}`);
      cur.querySelectorAll('.m-blank').forEach((el) => {
        const i = Number(el.dataset.blank);
        if (Number(values[i]) !== Number(blanks[i].expect)) el.classList.add('bad');
      });
      if (tries >= 2) {
        state.revealed = true;
        addLine(line.node, 'shown', line.label);
        L++;
        setTimeout(setup, 50);
      }
    };
    const guidedFooter = h('div.steps-footer', pad.keypad(), h('button.btn.primary.wide', { onclick: validate }, t('Valider l\'étape')));
    let freeCtrl = null;
    function toFree() {
      if (freeCtrl) return;
      cur.remove();
      label.remove();
      tools.remove();
      feedback.className = 'step-feedback';
      feedback.innerHTML = '';
      freeCtrl = free(L === 0 ? start : lines[L - 1].node);
      guidedFooter.replaceWith(freeCtrl.footer);
      state.footer = freeCtrl.footer;
      play('tap');
    }
    setup();
    return withFooter({
      ownFlow: true,
      footer: guidedFooter,
      idleHint: () => {
        if (freeCtrl) return freeCtrl.idleHint();
        const line = lines[L];
        if (!line) return false;
        const prev = L === 0 ? start : lines[L - 1].node;
        const opPath = nextOperationPath(prev);
        const sub = opPath ? getAt(prev, opPath) : null;
        const what = sub ? t(sub === prev ? 'Calcule {x}.' : 'Calcule d\'abord {x}.', { x: `<span class="m">${render(sub)}</span>` }) : '';
        const note = line.label && line.label !== t('On calcule.') ? line.label : '';
        say(`<p><b>${t('💡 Un coup de pouce :')}</b> ${[note, what].filter(Boolean).join(' ')}</p><p class="muted">${t('Touche une case grise, puis tape le nombre qui va dedans.')}</p>`);
        return true;
      },
      onKey: (e) => {
        if (freeCtrl) { freeCtrl.onKey(e); return; }
        if (/^[0-9]$/.test(e.key) || (e.key === '-' && item.signed)) pad.press(e.key);
        else if (e.key === 'Backspace') pad.press('back');
        else if (e.key === 'Enter') { e.preventDefault(); validate(); }
        else if (e.key === 'Tab' || e.key === 'ArrowRight') { e.preventDefault(); active = (active + 1) % blanks.length; paint(); }
        else if (e.key === 'ArrowLeft') { active = (active + blanks.length - 1) % blanks.length; paint(); }
      },
    });
  }

  // Tap-then-solve: tap the operation to do, type its result.
  function tapMode() {
    let cur = start;
    let pending = null; // path being computed, or 'simplify'
    let tries = 0;
    const exprBox = h('div.tap-expr');
    const ask = h('div.tap-ask');
    // Earlier states go in the history; the tappable line is the current one.
    history.firstChild.remove();
    body.append(h('p.hint-small', t('Touche l\'opération à calculer en premier.')), exprBox, ask, feedback);
    const input = new MathInput({ keysets: withScratch(item.tapKeys || 'frac'), placeholder: t('résultat'), onEnter: () => submit() });
    const paint = () => {
      exprBox.innerHTML = `<span class="m">${render(cur, { tap: !pending })}</span>`;
      exprBox.dataset.expr = print(cur);
      exprBox.querySelectorAll('.m-tap').forEach((b) => b.addEventListener('click', () => choose(parsePath(b.dataset.path))));
    };
    const choose = (path) => {
      if (locked()) return;
      const node = getAt(cur, path);
      if (isComputable(node)) {
        pending = path;
        tries = 0;
        input.set('');
        ask.innerHTML = '';
        ask.append(h('div.tap-sub', { 'data-expr': print(node) }, html(`<span class="m">${render(node)}</span>`), h('span.eq', '='), input.display));
        feedback.innerHTML = '';
        play('tap');
        paint();
        return;
      }
      let rule = 'priority_left_to_right';
      if (node.t !== 'bin') rule = 'ignore_parentheses';
      else if (node.l.t === 'pow' || node.r.t === 'pow') rule = 'pow_before_product';
      else if (node.l.t === 'paren' || node.r.t === 'paren') rule = 'ignore_parentheses';
      noteMistake({ rules: [rule], ambiguous: 1 }, '');
      const next = nextOperationPath(cur);
      if (next) exprBox.querySelector(`[data-path="${next.join('.')}"]`)?.classList.add('pulse');
    };
    const submit = () => {
      if (!pending || !input.value) return;
      if (pending === 'simplify') {
        const r = judgeAnswer(evaluate(cur), input.value, { form: 'irreducible' });
        if (r.kind === 'done') { play('good'); pushPast(); cur = r.node; ask.innerHTML = ''; paint(); finish(); return; }
        if (r.kind === 'simplify') { say(t('<p>C\'est mieux, mais on peut encore simplifier.</p>')); pushPast(); cur = r.node; paint(); input.set(''); return; }
        tries++;
        noteMistake(r.diag, t('Ce n\'est pas égal. Divise le numérateur et le dénominateur par un même nombre.'));
        if (tries >= 2) { state.revealed = true; pushPast(); cur = lit(evaluate(cur)); ask.innerHTML = ''; paint(); finish(); }
        return;
      }
      const node = getAt(cur, pending);
      const r = judgeAnswer(evaluate(node), input.value, { tree: node });
      if (r.kind === 'parse' || r.kind === 'unfinished') { input.flash(); say(`<p>${r.message}</p>`); return; }
      if (r.kind === 'wrong') {
        tries++;
        noteMistake(r.diag, t('Ce n\'est pas le bon résultat. Regarde bien l\'opération.'));
        if (tries < 2) return;
        state.revealed = true;
        apply(lit(evaluate(node)), 'shown');
        return;
      }
      play('good');
      feedback.innerHTML = '';
      apply(r.node, 'ok');
    };
    const pushPast = () => {
      const first = !history.children.length;
      history.appendChild(h(`div.step-line.past${first ? '.first' : ''}`,
        first ? null : h('span.eq', '='), html(`<span class="m">${render(cur)}</span>`)));
    };
    const apply = (result) => {
      const done = getAt(cur, pending);
      state.ops.push(done.t === 'bin' ? done.op : done.t === 'pow' ? '^' : done.t === 'sqrt' ? '√' : 'opp');
      pushPast();
      cur = tidy(replaceAt(cur, pending, result));
      pending = null;
      ask.innerHTML = '';
      if (isLiteral(cur)) {
        if (item.requireIrreducible && !isIrreducible(cur)) {
          pending = 'simplify';
          tries = 0;
          input.set('');
          ask.append(h('div.tap-sub', h('span', t('Simplifie :')), html(`<span class="m">${render(cur)}</span>`), h('span.eq', '='), input.display));
          return paint();
        }
        paint();
        finish();
        return;
      }
      paint();
    };
    paint();
    return withFooter({
      ownFlow: true,
      footer: h('div.steps-footer', input.keypad(), h('button.btn.primary.wide', { onclick: submit }, t('Valider'))),
      onKey: (e) => input.handleKey(e),
      idleHint: () => {
        const next = nextOperationPath(cur);
        if (pending == null && next) {
          exprBox.querySelector(`[data-path="${next.join('.')}"]`)?.classList.add('pulse');
          say(`<p><b>${t('💡 Un coup de pouce :')}</b> ${t('Les priorités : d\'abord les parenthèses, puis les puissances, puis × et ÷, puis + et −. Touche l\'opération qui clignote.')}</p>`);
          return true;
        }
        if (pending && pending !== 'simplify') {
          const node = getAt(cur, pending);
          say(`<p><b>${t('💡 Un coup de pouce :')}</b> ${t('Calcule {x}.', { x: `<span class="m">${render(node)}</span>` })} ${nodeHint(node)}</p>`);
          return true;
        }
        if (pending === 'simplify') { say(`<p><b>${t('💡 Un coup de pouce :')}</b> ${t('Cherche un nombre qui divise le numérateur et le dénominateur (2, 3, 5…), et divise les deux.')}</p>`); return true; }
        return false;
      },
    });
  }

  // Free lines: the student rewrites the expression one step at a time.
  function free(from = start) {
    let last = from;
    let wrongHere = 0;
    let hintLevel = 0;
    const input = new MathInput({ keysets: keysForItem(item, item.keys || 'ops'), placeholder: t('écris la ligne suivante'), onEnter: () => submit() });
    const row = h('div.step-line.current', h('span.eq', '='), input.display);
    const tools = h('div.step-tools',
      h('button.btn.small.ghost', { type: 'button', onclick: () => { input.set(print(last)); } }, t('⧉ Recopier la ligne')),
      h('button.btn.small.ghost', { type: 'button', onclick: () => hint() }, t('💡 Indice')));
    body.append(row, tools, feedback);
    const hint = () => {
      const step = nextStep(last);
      if (!step) return;
      if (hintLevel === 0) {
        hintLevel = 1;
        say(`<p><b>${t('Indice :')}</b> ${step.label}</p>`);
      } else {
        state.revealed = true;
        hintLevel = 0;
        last = step.node;
        addLine(step.node, 'shown', step.label);
        say(t('<p>Voilà cette étape. À toi pour la suite !</p>'));
        input.set('');
        if (isLiteral(last) && (!item.requireIrreducible || isIrreducible(last))) finish();
      }
    };
    const submit = () => {
      if (!input.value) return;
      const r = judgeLine(last, input.value, { requireIrreducible: item.requireIrreducible });
      if (r.kind === 'parse') { input.flash(); say(`<p>${r.message}</p>`); return; }
      if (r.kind === 'same') { say(t('<p>Cette ligne est la même que la précédente : fais au moins un calcul.</p>')); return; }
      if (r.kind === 'wrong') {
        wrongHere++;
        noteMistake(r.diag, t('Cette ligne n\'est plus égale à la précédente. Vérifie ton calcul.'));
        if (wrongHere >= 2) feedback.insertAdjacentHTML('beforeend', t('<p class="muted">Tu peux demander un indice.</p>'));
        return;
      }
      play('good');
      state.ops.push(...(r.ops || []));
      last = r.node;
      wrongHere = 0;
      hintLevel = 0;
      addLine(r.node, 'ok');
      input.set('');
      if (r.kind === 'simplify') { say(t('<p>C\'est juste ! Simplifie encore pour finir.</p>'), 'good'); return; }
      feedback.innerHTML = '';
      feedback.className = 'step-feedback';
      if (r.kind === 'done') finish();
    };
    return withFooter({
      ownFlow: true,
      footer: h('div.steps-footer', input.keypad(), h('button.btn.primary.wide', { onclick: submit }, t('Valider la ligne'))),
      onKey: (e) => input.handleKey(e),
      // Idle: the next move in words, without doing it (hint level 0).
      idleHint: () => {
        const step = nextStep(last);
        if (!step) return false;
        if (hintLevel === 0) hintLevel = 1;
        say(`<p><b>${t('💡 Un coup de pouce :')}</b> ${step.label}</p><p class="muted">${t('Recopie la ligne (⧉) et change seulement ce que tu calcules. Tu peux écrire un calcul entier, comme 1/(3 + 4).')}</p>`);
        return true;
      },
    });
  }
};

// The method for one operation of numbers, in a sentence.
function nodeHint(node) {
  if (node?.t !== 'bin') return '';
  const fr = (n) => n.t === 'frac';
  if ((node.op === '+' || node.op === '-') && (fr(node.l) || fr(node.r))) return t('Pour additionner ou soustraire des fractions, mets-les d\'abord au même dénominateur.');
  if (node.op === '×' && (fr(node.l) || fr(node.r))) return t('Pour multiplier des fractions : numérateur × numérateur, dénominateur × dénominateur.');
  if (node.op === '÷' && (fr(node.l) || fr(node.r))) return t('Diviser par une fraction, c\'est multiplier par son inverse.');
  return '';
}

// A keypad with the scratch tab (operations and brackets) after it.
function withScratch(keys) {
  const tabs = tabsOf(keys);
  const have = new Set(tabs.flatMap((x) => x.keys));
  const missing = SCRATCH.filter((k) => !have.has(k));
  if (missing.length) tabs.push({ id: 'scratch', keys: [...missing, 'left', 'right', 'back'] });
  return tabs;
}

export { M };
