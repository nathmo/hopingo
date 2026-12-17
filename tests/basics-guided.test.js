// Addition in columns, guided simplification, × and ÷ by 10, 100, 1 000,
// fractions equal to 1, and repairs that show the lesson again.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layout, addColumns, columnSum, diagnose } from '../js/math/column.js';
import { suggestDivisor, checkStep, checkDivisor, chain } from '../js/math/simplify.js';
import { GEN as CALC } from '../js/content/calcul.js';
import { GEN as FRAC } from '../js/content/fractions.js';
import { stageOf } from '../js/engine/guidance.js';
import { COLUMN_STAGES } from '../js/ui/column.js';
import { SIMPLIFY_STAGES } from '../js/ui/simplify.js';
import { RULE_BY_ID } from '../js/math/malrules.js';
import { judgeAnswer } from '../js/math/judge.js';
import { parse, evaluate } from '../js/math/expr.js';

const seeded = (seed) => {
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  return { int: (a, b) => a + Math.floor(r() * (b - a + 1)), chance: (p) => r() < p, pick: (a) => a[Math.floor(r() * a.length)], shuffle: (a) => [...a] };
};

test('columns: units under units, commas under commas, carries', () => {
  assert.deepEqual(layout(['12,5', '3,75']).rows, [['', '5', '2', '1'], ['5', '7', '3', '']]);
  const A = addColumns(['47', '38']);
  assert.equal(A.total, '85');
  assert.deepEqual(A.carries, [0, 1]);
  assert.equal(addColumns(['999', '1']).total, '1000');
  // Three numbers: a carry of 2.
  assert.deepEqual(addColumns(['58', '67', '79']).carries, [0, 2, 2]);
  assert.equal(addColumns(['0,6', '0,45']).total, '1,05');
  assert.deepEqual(columnSum(['47', '38'], 1).terms, [1, 4, 3]);
});

test('columns: a forgotten carry is named', () => {
  assert.equal(diagnose(['47', '38'], ['5', '7']).rule, 'col_forget_carry');
  assert.equal(diagnose(['999', '1'], ['0', '0', '0', '']).rule, 'col_forget_carry');
  assert.equal(diagnose(['47', '38'], ['5', '9']).rule, null);
  assert.ok(RULE_BY_ID.col_forget_carry);
});

test('columns: every level gives the carries it promises', () => {
  const rng = seeded(5);
  const want = { 1: [0, 0], 2: [1, 1], 3: [2, 3], 4: [1, 4], 5: [1, 4] };
  for (let level = 1; level <= 5; level++) {
    for (let i = 0; i < 40; i++) {
      const it = CALC['cm-add-col'](level, rng);
      const A = addColumns(it.nums);
      const n = A.carries.filter((k) => k > 0).length;
      assert.ok(n >= want[level][0] && n <= want[level][1], `${level} ${it.nums} ${n}`);
      assert.equal(it.expected, A.total);
      assert.equal(Number(it.expected.replace(',', '.')).toFixed(3), it.nums.reduce((s, x) => s + Number(x.replace(',', '.')), 0).toFixed(3));
      if (level === 5) assert.ok(it.nums.some((x) => x.includes(',')));
    }
  }
});

test('simplify: a divisor and a reason the student can check', () => {
  assert.deepEqual(suggestDivisor(12, 18).k, 2);
  assert.equal(suggestDivisor(30, 40).k, 10);
  assert.equal(suggestDivisor(15, 21).k, 3);
  assert.equal(suggestDivisor(14, 21).k, 7);
  assert.equal(suggestDivisor(9, 16), null);
  assert.deepEqual(chain(12, 18).map((s) => s.k), [2, 3]);
});

test('simplify: steps checked, the traps named', () => {
  assert.ok(checkStep(12, 18, 6, 9, 2).ok);
  assert.equal(checkStep(12, 18, 10, 16, 2).rule, 'simplify_subtract');
  assert.equal(checkStep(12, 18, 6, 18, 2).rule, 'simplify_one_part');
  // Without a divisor given: any whole common factor.
  assert.equal(checkStep(12, 18, 2, 3).k, 6);
  assert.ok(!checkStep(12, 18, 5, 9).ok);
  assert.ok(!checkDivisor(12, 18, 4).ok);
  assert.ok(!checkDivisor(12, 18, 1).ok);
  assert.ok(checkDivisor(12, 18, 6).ok);
});

test('simplify: guided up to level 3, level 4 guided with the extra help', () => {
  const rng = seeded(3);
  for (let level = 1; level <= 5; level++) {
    for (let i = 0; i < 20; i++) {
      const it = FRAC['frac-simplify'](level, rng);
      if (level <= 3) {
        assert.equal(it.type, 'simplify');
        const [p, q] = it.expectedPair;
        assert.equal(it.a * q, it.b * p);
        // Several divisors from level 2 on.
        if (level >= 2) assert.ok(chain(it.a, it.b).length >= 2, `${it.a}/${it.b}`);
      } else {
        assert.equal(it.type, 'answer');
        assert.equal(!!it.guided, level === 4);
      }
    }
  }
  // The extra help keeps each level more guided.
  assert.deepEqual([1, 2, 3, 4, 5].map((l) => stageOf(l, SIMPLIFY_STAGES, false)), [1, 2, 3, 3, 3]);
  assert.deepEqual([1, 2, 3, 4, 5].map((l) => stageOf(l, SIMPLIFY_STAGES, true)), [1, 1, 2, 3, 3]);
  assert.ok([1, 2, 3, 4, 5].every((l) => stageOf(l, COLUMN_STAGES, true) <= stageOf(l, COLUMN_STAGES, false)));
});

test('× and ÷ by 10, 100, 1 000: right answers, the traps named', () => {
  const rng = seeded(9);
  for (let level = 1; level <= 5; level++) {
    for (let i = 0; i < 40; i++) {
      const it = CALC['dec-mul10'](level, rng);
      const r = judgeAnswer(evaluate(parse(it.expected)), it.expected, { form: it.form });
      assert.equal(r.kind, 'done', `${it.prompt} ${it.expected}`);
      for (const tr of it.traps) {
        assert.ok(RULE_BY_ID[tr.rule], tr.rule);
        assert.ok(!evaluate(parse(tr.value)).eq(evaluate(parse(it.expected))), `${it.prompt} trap ${tr.value}`);
      }
    }
  }
  // 3,45 × 10 = 3,450: the « add a zero » trap.
  const it = (() => { const r = seeded(1); for (;;) { const x = CALC['dec-mul10'](2, r); if (x.traps.some((t) => t.rule === 'dec_append_zero')) return x; } })();
  assert.ok(it.traps.find((t) => t.rule === 'dec_append_zero'));
});

test('fractions: a comma-shift mistake sends to « Multiplier et diviser par 10, 100, 1 000 »', () => {
  assert.equal(RULE_BY_ID.frac_dec_shift.repair, 'dec-mul10');
  assert.equal(RULE_BY_ID.percent_shift.repair, 'dec-mul10');
  const r = seeded(2);
  let it;
  do { it = FRAC['frac-decimal'](4, r); } while (!(it.traps || []).length);
  assert.ok(it.traps.every((t) => t.rule === 'frac_dec_shift'));
});

test('fractions equal to 1: which one, and compared to 1', () => {
  const rng = seeded(4);
  let which = 0;
  let vs = 0;
  for (let i = 0; i < 80; i++) {
    const a = FRAC['frac-whole'](2, rng);
    if (a.key.includes('which-one')) { which++; assert.equal(a.options.filter((o) => o.correct).length, 1); }
    const b = FRAC['frac-whole'](3, rng);
    if (b.key.includes('vs-one')) {
      vs++;
      const [n, d] = b.key.split(':')[2].split('/').map(Number);
      const right = b.options.find((o) => o.correct).value;
      assert.equal(right, n === d ? '=' : n < d ? '<' : '>');
    }
  }
  assert.ok(which > 5 && vs > 5);
});

test('stuck at level 1 on a comma shift in fractions: back to the ×10 lesson, from its card', async () => {
  const { skillState, recordAnswer } = await import('../js/engine/learner.js');
  const { newProfileData } = await import('../js/engine/rewards.js');
  const p = { id: 'x', name: 'a', avatar: '🦊', year: 8, track: 'pre', ...newProfileData() };
  const ds = skillState(p, 'dec-mul10');
  Object.assign(ds, { introduced: true, level: 2, p: 0.9, mastered: true });
  const fs = skillState(p, 'frac-decimal');
  fs.level = 1;
  let events = [];
  for (let i = 0; i < 6 && !events.some((e) => e.type === 'repair'); i++) {
    events = recordAnswer(p, { skill: 'frac-decimal', level: 1, correct: false, rtSec: 10, expectedSec: 20, rules: ['frac_dec_shift'], ambiguous: 1 });
  }
  const rep = events.find((e) => e.type === 'repair');
  assert.ok(rep, 'a repair');
  assert.equal(rep.target, 'dec-mul10');
  assert.equal(fs.repair, 'dec-mul10');
  // The lesson comes again from its explanation card.
  assert.equal(ds.introduced, false);
});

test('0,375 as a fraction: over 1 000 then simplified, with ×10/100/1000 first', async () => {
  const { SKILL_BY_ID } = await import('../js/content/skills.js');
  assert.ok(SKILL_BY_ID['frac-decimal'].prereqs.includes('dec-mul10'));
  const rng = seeded(6);
  let it;
  do { it = FRAC['frac-decimal'](5, rng); } while (it.type !== 'answer');
  const s = it.prompt.match(/>([\d,]+)</)[1];
  const p = 10 ** s.split(',')[1].length;
  const v = evaluate(parse(it.expected));
  assert.equal(judgeAnswer(v, it.expected, { form: it.form }).kind, 'done');
  // 375/1000 is right but not finished; 0,375 is not a fraction.
  assert.equal(judgeAnswer(v, `${s.replace(',', '')}/${p}`, { form: it.form }).kind, 'simplify');
  assert.equal(judgeAnswer(v, s, { form: it.form }).kind, 'form');
  assert.match(it.solution[0].math, new RegExp(`/${p}$`));
});

test('a new prerequisite does not lock a skill already started', async () => {
  const { skillState, adoptNewSkills, isUnlocked } = await import('../js/engine/learner.js');
  const { newProfileData } = await import('../js/engine/rewards.js');
  // A 6th-year student already working on « Fractions et décimaux », from
  // before « Multiplier et diviser par 10, 100, 1 000 » existed.
  const p = { id: 'y', name: 'b', avatar: '🦊', year: 6, track: 'pre', ...newProfileData() };
  p.placement = { done: true };
  Object.assign(skillState(p, 'frac-read'), { mastered: true, p: 0.95, level: 4 });
  Object.assign(skillState(p, 'frac-decimal'), { attempts: 5, level: 2 });
  delete p.skills['dec-mul10'];
  adoptNewSkills(p);
  assert.ok(p.skills['dec-mul10'].mastered);
  assert.ok(isUnlocked(p, 'frac-decimal'));
});
