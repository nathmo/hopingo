// Changes asked after a student used the app (2026-11-18/19): warm-up of the
// placement test, a module's entry test from anywhere, trained enough
// today, success after correcting a line, steps and hints on fast facts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS, SKILL_BY_ID, unitPath } from '../js/content/skills.js';
import { makeRng } from '../js/content/random.js';
import { generate } from '../js/content/generators.js';
import { newProfileData } from '../js/engine/rewards.js';
import {
  skillState, recordAnswer, nextFocus, noteLessonBranch, isUnlocked, tiredLevel, todayCount, DAILY_DOSE,
  activeBranches, pinBranch,
} from '../js/engine/learner.js';
import { Lesson } from '../js/engine/session.js';
import { Skim, placementPlan, missingEntry } from '../js/engine/placement.js';
import { StepChain } from '../js/judges/steps.js';
import { setClock, DAY } from '../js/engine/time.js';

const T0 = new Date('2026-11-20T10:00:00').getTime();
let clock = T0;
setClock(() => clock);
const profile = (year, extra = {}) => ({ id: 'p', name: 'T', year, track: 'unknown', createdAt: T0, ...newProfileData(), placement: { done: true }, ...extra });
const master = (p, id) => Object.assign(skillState(p, id), { p: 0.97, level: 5, mastered: true, attempts: 6, correct: 6 });
const answer = (p, skill, correct = true) => recordAnswer(p, { skill, level: 1, correct, rtSec: 3, expectedSec: 10 });

test('placement: the first question is a warm-up (slow is fine, a first miss is asked again)', () => {
  const p = profile(9);
  const skim = new Skim(p, makeRng(4));
  const first = skim.next();
  assert.ok(skim.warmup);
  // A first miss: no move of the search, the same skill comes again.
  const r = skim.answer(first, { correct: false, slow: false });
  assert.equal(r.again, true);
  assert.equal(skim.count, 0);
  const again = skim.next();
  assert.equal(again.skill, first.skill);
  assert.ok(skim.warmup);
  // Right but slow: known on the warm-up.
  const lo = skim.lo;
  skim.answer(again, { correct: true, slow: true });
  assert.ok(skim.lo > lo, 'a slow right warm-up counts as known');
  assert.ok(!skim.warmup);
  // The grace is used once: later, slow means not known.
  const third = skim.next();
  const hi = skim.hi;
  assert.equal(skim.answer(third, { correct: true, slow: true }).again, false);
  assert.ok(skim.hi < hi);
});

test('placement: a line corrected on the way is not « known » after the warm-up', () => {
  const p = profile(9);
  const skim = new Skim(p, makeRng(4));
  skim.answer(skim.next(), { correct: true, slow: false });
  const item = skim.next();
  const hi = skim.hi;
  skim.answer(item, { correct: true, slow: false, corrected: true });
  assert.ok(skim.hi < hi);
});

test('a module entry test asks first what the module needs from other units', () => {
  const p = profile(7);
  const before = missingEntry(p, 'puissances');
  assert.ok(before.length > 0);
  assert.ok(before.every((id) => SKILL_BY_ID[id].unit !== 'puissances'));
  const [seg] = placementPlan(p, 'puissances');
  assert.equal(seg.order[seg.start], unitPath('puissances')[0].id, 'starts at the module\'s first skill');
  assert.ok(!isUnlocked(p, unitPath('puissances')[0].id) || before.length === 0);
  // Knows the first 2 skills of the module: everything before counts as known.
  const own = unitPath('puissances').map((s) => s.id);
  const skim = new Skim(p, makeRng(7), { unit: 'puissances' });
  let item;
  while ((item = skim.next())) skim.answer(item, { correct: own.indexOf(item.skill) < 2, slow: false });
  const res = skim.finish();
  assert.equal(res.boundary, 2);
  assert.equal(res.skill, own[2]);
  assert.ok(before.every((id) => p.skills[id].testedOut), 'the entry skills are known');
  assert.ok(isUnlocked(p, own[2]), 'the module is open where the test stopped');
  assert.equal(p.placement.units.puissances.boundary, 2);
});

test('a module entry test failed at once starts with what is missing', () => {
  const p = profile(7);
  const skim = new Skim(p, makeRng(7), { unit: 'puissances' });
  let item;
  while ((item = skim.next())) skim.answer(item, { correct: false, slow: false });
  const res = skim.finish();
  assert.ok(res.skill);
  assert.ok(isUnlocked(p, res.skill), `${res.skill} can be started`);
});

test('a unit without missing prerequisites keeps the plain unit test', () => {
  const p = profile(7);
  for (const s of SKILLS) if (s.unit === 'calcul') master(p, s.id);
  const units = ['fractions'];
  for (const u of units) {
    if (missingEntry(p, u).length) continue;
    const [seg] = placementPlan(p, u);
    assert.equal(seg.order.length, unitPath(u).length);
  }
});

test('trained enough today: three steps of fading, back to fresh the next day', () => {
  clock = T0;
  const p = profile(7);
  const id = 'cm-add20';
  for (let i = 0; i < DAILY_DOSE[0] - 1; i++) answer(p, id);
  assert.equal(tiredLevel(p.skills[id]), 0);
  answer(p, id);
  assert.equal(tiredLevel(p.skills[id]), 1);
  for (let i = 0; i < DAILY_DOSE[2] - DAILY_DOSE[0]; i++) answer(p, id);
  assert.equal(tiredLevel(p.skills[id]), 3);
  // Indirect credit (level 0) does not count.
  const n = todayCount(p.skills[id]);
  recordAnswer(p, { skill: id, level: 0, correct: true, rtSec: 0, expectedSec: 1, weight: 0.3 });
  assert.equal(todayCount(p.skills[id]), n);
  clock = T0 + DAY;
  assert.equal(tiredLevel(p.skills[id]), 0);
  clock = T0;
});

test('« Continuer » leaves a branch trained enough today when another one is fresh', () => {
  clock = T0;
  const p = profile(7);
  for (const s of SKILLS) if (s.unit === 'calcul') master(p, s.id);
  const first = nextFocus(p);
  noteLessonBranch(p, first);
  for (let i = 0; i < DAILY_DOSE[0]; i++) answer(p, first, i % 2 === 0);
  const next = nextFocus(p);
  assert.notEqual(SKILL_BY_ID[next].unit, SKILL_BY_ID[first].unit);
  // Even a pinned branch gives way, and comes back the next day.
  pinBranch(p, SKILL_BY_ID[first].unit);
  assert.notEqual(SKILL_BY_ID[nextFocus(p)].unit, SKILL_BY_ID[first].unit);
  clock = T0 + DAY;
  assert.equal(SKILL_BY_ID[nextFocus(p)].unit, SKILL_BY_ID[first].unit);
  clock = T0;
  assert.ok(activeBranches(p).length >= 1);
});

test('right after correcting a line: counts as right with help, the trap is noted', () => {
  clock = T0;
  const p = profile(9);
  const item = { ...generate('frac-add-same', 2, makeRng(1)), level: 2 };
  const lesson = new Lesson(p, { kind: 'skill', skill: item.skill }, makeRng(1));
  const st = skillState(p, item.skill);
  st.level = 2;
  const before = st.p;
  const r = lesson.answer(item, { correct: true, corrected: true, rtSec: 5, rules: ['add_denominators'], ambiguous: 1 });
  assert.ok(st.p > before, 'mastery goes up');
  assert.equal(st.good, 0, 'no step towards a level up');
  assert.equal(st.bad, 0, 'not a mistake');
  assert.equal(r.xp, 2);
  assert.equal(lesson.retries.length, 0, 'the question does not come back');
  assert.equal(p.traps.add_denominators.count, 1);
  assert.equal(lesson.combo, 1);
});

test('fast facts: steps from 11², the pattern as a hint, times tables stay fast', () => {
  const rng = makeRng(3);
  for (let i = 0; i < 20; i++) {
    const it = generate('sq-25', 5, rng);
    if (it.fact.startsWith('rsq')) continue;
    const n = Number(it.start.replace('^2', ''));
    assert.ok(n > 10);
    assert.match(it.hint, /\(a \+ b\)² = a² \+ 2ab \+ b²|× 100/);
    assert.ok(!it.hint.includes(`= ${n * n}`), 'the hint does not give the result');
  }
  const tab = generate('tab-678', 3, rng);
  assert.equal(tab.start, undefined);
  for (const sk of ['cm-add1', 'cm-add2']) {
    const it = generate(sk, 4, rng);
    assert.ok(it.start && it.hint && !it.hint.endsWith(`= ${it.expected}`));
  }
  const c = new StepChain({ type: 'answer', start: { math: '23^2' }, expected: '529' });
  assert.equal(c.submit('(20+3)^2').kind, 'ok');
  assert.equal(c.submit('20^2+2×20×3+3^2').kind, 'ok');
  assert.equal(c.submit('400+130+9').kind, 'wrong');
  assert.equal(c.submit('400+120+9').kind, 'ok');
});

test('a fact written in steps is not slow for the skill', () => {
  clock = T0;
  const p = profile(8);
  const item = generate('sq-25', 2, makeRng(2), p);
  const lesson = new Lesson(p, { kind: 'skill', skill: 'sq-25' }, makeRng(2));
  const st = skillState(p, 'sq-25');
  st.level = item.level;
  lesson.answer(item, { correct: true, untimed: true, rtSec: 60 });
  assert.equal(st.slow, 0);
  assert.equal(st.good, 1);
});
