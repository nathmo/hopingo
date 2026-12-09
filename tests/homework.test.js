// What came with the homework of 2026-11: the placement window (±3 years),
// the conversion table, the scratch keys of number answers, the idle
// nudge, the typing course, and the physics skills of the homework.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { SKILLS, SKILL_BY_ID, UNITS, unitPath } from '../js/content/skills.js';
import { newProfileData } from '../js/engine/rewards.js';
import { Skim, placementPlan, placementWindow, WINDOW } from '../js/engine/placement.js';
import { makeRng } from '../js/content/random.js';
import { generate } from '../js/content/generators.js';
import { CHECKERS } from '../js/math/checkers.js';
import { RULE_BY_ID } from '../js/math/malrules.js';
import { TABLES, place, read, convert, unitCell, cellCount } from '../js/math/convtable.js';
import { keysForItem } from '../js/ui/keys-needed.js';
import { idleDelay } from '../js/engine/idle.js';
import { LAYOUTS, strokesOf, keysOf, HOME, landmarksOf } from '../js/typing/layouts.js';
import { LESSONS, lessonText, scoreOf, starsOf, charsOf } from '../js/typing/lessons.js';
import { TEMPLATES, drawProblem } from '../js/content/physique/problems.js';
import { sigText } from '../js/content/physique/homework.js';
import { hardPrereqs, bandOf } from '../js/engine/tree-layout.js';
import { TOPICS, topicOf, topicSections, topicSkills } from '../js/content/topics.js';
import { trailLayout, trailPath } from '../js/engine/trail.js';
import { dueSkills, nextFocus } from '../js/engine/learner.js';

const T0 = Date.UTC(2026, 10, 18);
const profile = (year, extra = {}) => ({ id: 'p', name: 'T', year, track: 'unknown', createdAt: T0, ...newProfileData(), placement: { done: false }, ...extra });

// ---------- placement ----------

test('placement: the search stays within ±3 years of the chosen year', () => {
  for (const year of [7, 9, 10, 11]) {
    const p = profile(year);
    const [seg] = placementPlan(p);
    const years = seg.order.map((id) => SKILL_BY_ID[id].year);
    assert.ok(Math.min(...years) >= year - WINDOW, `${year}H: ${Math.min(...years)}`);
    assert.ok(Math.max(...years) <= year + WINDOW, `${year}H: ${Math.max(...years)}`);
  }
  // A student who knows the whole window: what lies above it is not tested.
  const p = profile(9);
  const { to } = placementWindow(p);
  const skim = new Skim(p, makeRng(3));
  let item;
  const asked = [];
  while ((item = skim.next())) { asked.push(item.skill); skim.answer(item, { correct: true, slow: false }); }
  const { skill } = skim.finish();
  assert.ok(asked.every((id) => SKILL_BY_ID[id].year <= 9 + WINDOW));
  // The next skill to learn comes after the window's skills; nothing above it is marked known.
  assert.ok(SKILL_BY_ID[skill].index >= placementWindow(p).from);
  assert.ok(SKILLS.filter((s) => s.year > 9 + WINDOW).every((s) => !p.skills[s.id]?.testedOut));
  assert.ok(to > 0);
  // Everything below the window counts as known.
  assert.ok(SKILLS.filter((s) => s.year < 9 - WINDOW && !s.optional).every((s) => p.skills[s.id]?.testedOut));
});

test('placement: the years below the window open only when the window is all unknown', () => {
  // Something known in the window: no second search.
  const p = profile(11);
  const { from } = placementWindow(p);
  const skim = new Skim(p, makeRng(5));
  let item;
  while ((item = skim.next())) skim.answer(item, { correct: SKILL_BY_ID[item.skill].index < from + 3, slow: false });
  assert.equal(skim.plan.length, 1);
  skim.finish();
  assert.ok(SKILLS.slice(0, from).filter((s) => !s.optional).every((s) => p.skills[s.id]?.testedOut));
  // Nothing known: the search goes on below the window, and finds the boundary there.
  const q = profile(11);
  const w = placementWindow(q);
  const skim2 = new Skim(q, makeRng(5));
  while ((item = skim2.next())) skim2.answer(item, { correct: SKILL_BY_ID[item.skill].index < 20, slow: false });
  assert.equal(skim2.plan.length, 2);
  assert.ok(skim2.plan[1].below && skim2.plan[1].order.length === w.from);
  const { boundary } = skim2.finish();
  assert.ok(boundary <= 20 && boundary >= 15, `boundary ${boundary}`);
  assert.ok(!q.skills[SKILLS[w.from].id]?.testedOut, 'the window is not marked known');
});

// ---------- conversion table ----------

test('conversion table: digits, comma, reading', () => {
  assert.equal(cellCount('area'), 14);
  assert.equal(unitCell('length', 'm'), 3);
  assert.equal(unitCell('area', 'ha'), unitCell('area', 'hm²'));
  assert.equal(unitCell('volume', 'L'), unitCell('volume', 'dm³'));
  assert.equal(unitCell('volume', 'mL'), unitCell('volume', 'cm³'));
  assert.equal(convert('length', 'm', '3,45', 'cm').text, '345');
  assert.equal(convert('length', 'mm', '45', 'm').text, '0,045');
  assert.equal(convert('area', 'm²', '1,2', 'cm²').text, '12000');
  assert.equal(convert('area', 'cm²', '5', 'm²').text, '0,0005');
  assert.equal(convert('volume', 'L', '0,75', 'cm³').text, '750');
  assert.equal(convert('volume', 'm³', '2,4', 'L').text, '2400');
  assert.equal(convert('volume', 'cm³', '45', 'm³').text, '0,000045');
  const p = place('length', 'km', '0,2');
  assert.equal(read(p.cells, p.comma), '0,2');
  assert.equal(read(p.cells, unitCell('length', 'm')), '200');
  assert.equal(read(Array(7).fill(''), 3), null);
});

test('conversion table items: consistent at every level, in their skills', () => {
  const rng = makeRng(21);
  let tables = 0;
  for (const skill of ['u-table', 'u-length', 'u-area', 'u-volume']) {
    for (let level = 1; level <= 5; level++) {
      for (let i = 0; i < 60; i++) {
        const it = generate(skill, level, rng);
        if (it.type !== 'convtable') continue;
        tables += 1;
        const where = `${skill} L${level} ${it.key}`;
        assert.equal(convert(it.kind, it.from, it.x, it.to).text, it.expected, where);
        assert.ok(Math.abs(Number(it.expected.replace(',', '.')) - it.value) < 1e-12, where);
        assert.ok(place(it.kind, it.to, it.expected), `${where}: the answer fits in the table`);
        assert.ok(it.blanks.length < TABLES[it.kind].units.length, where);
        for (const tr of it.traps) assert.notEqual(tr.value, it.value, where);
        for (const b of it.baits) assert.ok(RULE_BY_ID[b], `${where}: ${b}`);
      }
    }
  }
  assert.ok(tables > 100);
});

// ---------- scratch pad, idle nudge ----------

test('a number answer can write whole calculations: 1/(3 + 4)', () => {
  const rng = makeRng(2);
  for (const skill of ['frac-add-any', 'frac-mul', 'u-length', 'ph-si', 'pct-of']) {
    for (let level = 1; level <= 5; level++) {
      const it = generate(skill, level, rng);
      if (it.type !== 'answer') continue;
      const keys = keysForItem(it).flatMap((x) => x.keys);
      for (const k of ['+', '-', '×', '÷', '(', ')', 'frac']) assert.ok(keys.includes(k), `${skill} L${level}: ${k}`);
    }
  }
});

test('the idle nudge comes after 30 s on simple questions, later on long ones', () => {
  const rng = makeRng(4);
  assert.equal(idleDelay(generate('frac-add-any', 1, rng)), 30);
  assert.equal(idleDelay(generate('tab-678', 2, rng)), 30);
  assert.equal(idleDelay(generate('u-table', 2, rng)), 30);
  assert.ok(idleDelay(generate('ph6-meca', 3, rng)) >= 60);
  assert.ok(idleDelay(generate('lit-polynomial', 4, rng)) > 30);
});

// ---------- typing course ----------

test('typing: every layout can type every lesson, with the right fingers', () => {
  for (const lay of Object.keys(LAYOUTS)) {
    const keys = keysOf(lay);
    for (const [f, code] of Object.entries(HOME)) assert.ok(keys.some((k) => k.code === code), `${lay} ${f}`);
    LESSONS.forEach((L, i) => {
      for (const lang of ['fr', 'en']) {
        const lines = lessonText(i, lay, lang, 7 + i);
        assert.ok(lines.length >= 3 && lines.every((l) => l.length > 10), `${lay} ${L.id}`);
        for (const c of lines.join(' ')) assert.ok(strokesOf(lay, c), `${lay} ${L.id}: « ${c} »`);
        // A lesson only uses keys learnt so far (the sentences aside).
        if (!L.sentences && !L.capitals) {
          const known = new Set(LESSONS.slice(0, i + 1).flatMap((x) => charsOf(lay, x.keys)));
          for (const c of lines.join('')) if (c !== ' ') assert.ok(known.has(c), `${lay} ${L.id}: « ${c} » not learnt yet`);
        }
      }
    });
  }
  // A capital: the letter, and the Shift of the other hand.
  assert.deepEqual(strokesOf('ch-fr', 'A').map((s) => s.code), ['KeyA', 'ShiftRight']);
  assert.deepEqual(strokesOf('ch-fr', 'z').map((s) => s.code), ['KeyY']);
  assert.deepEqual(strokesOf('us', 'z').map((s) => s.code), ['KeyZ']);
  assert.equal(strokesOf('us', 'j')[0].finger, 'RI');
  // The US keyboard has its own shape (ANSI): no key next to left Shift,
  // « \\ » above a one-row Enter; keys never overlap.
  for (const lay of Object.keys(LAYOUTS)) {
    const keys = keysOf(lay);
    for (const a of keys) for (const b of keys) if (a !== b && a.y === b.y) assert.ok(a.x + a.w <= b.x + 1e-9 || b.x + b.w <= a.x + 1e-9, `${lay}: ${a.code} over ${b.code}`);
    assert.ok(keys.every((k) => k.x >= 0 && k.x + k.w <= 15 + 1e-9), lay);
  }
  const us = keysOf('us');
  assert.ok(!us.some((k) => k.code === 'IntlBackslash'));
  assert.deepEqual([us.find((k) => k.code === 'Backslash').y, us.find((k) => k.code === 'Backslash').normal], [1, '\\']);
  assert.equal(us.find((k) => k.code === 'KeyZ').x, 2.25);
  assert.deepEqual(landmarksOf('us'), { top: 'qwerty', afterL: ';' });
  assert.deepEqual(landmarksOf('ch-fr'), { top: 'qwertz', afterL: 'é' });
  assert.deepEqual(landmarksOf('fr'), { top: 'azerty', afterL: 'm' });
});

test('typing: the lessons are optional skills on the path', () => {
  const kb = unitPath('clavier');
  assert.equal(kb.length, LESSONS.length);
  assert.ok(kb.every((s) => s.optional && s.intro.anim.id === 'typing'));
  // A chain: each lesson needs the one before.
  kb.slice(1).forEach((s, i) => assert.deepEqual(s.prereqs, [kb[i].id]));
  // Never brought by the path, the placement or the reviews.
  const p = profile(9);
  const skim = new Skim(p, makeRng(3));
  let item;
  while ((item = skim.next())) { assert.notEqual(SKILL_BY_ID[item.skill].unit, 'clavier'); skim.answer(item, { correct: true, slow: false }); }
  skim.finish();
  assert.ok(kb.every((s) => !p.skills[s.id]?.testedOut && !p.skills[s.id]?.mastered));
  assert.ok(!dueSkills(p, Date.now() + 1e12).some((id) => SKILL_BY_ID[id].unit === 'clavier'));
  for (let k = 0; k < 5; k++) assert.notEqual(SKILL_BY_ID[nextFocus(p)]?.unit, 'clavier');
  // The items: one line the layout can type, with the keys learnt so far.
  const rng = makeRng(6);
  for (const s of kb) for (let level = 1; level <= 5; level++) {
    const it = generate(s.id, level, rng, { typing: { layout: 'us' } });
    assert.equal(it.type, 'typing');
    assert.equal(it.layout, 'us');
    assert.ok(it.text.length >= 8 && it.text === it.text.trim(), `${s.id} L${level}: « ${it.text} »`);
    for (const c of it.text) assert.ok(strokesOf('us', c), `${s.id} L${level}: « ${c} »`);
  }
});

test('typing: scores and stars', () => {
  const s = scoreOf({ chars: 100, errors: 2, seconds: 60 });
  assert.ok(Math.abs(s.wpm - 20) < 1e-9);
  assert.equal(starsOf(s), 2);
  assert.equal(starsOf(scoreOf({ chars: 100, errors: 10, seconds: 30 })), 0);
  assert.equal(starsOf(scoreOf({ chars: 150, errors: 0, seconds: 60 })), 3);
  // « 95 % » on screen, accepted from 94 %.
  assert.equal(starsOf({ accuracy: 0.94, wpm: 10 }), 1);
  assert.equal(starsOf({ accuracy: 0.939, wpm: 30 }), 0);
});

// ---------- physics skills of the homework ----------

const NEW = ['ph-quantities', 'ph-sigfig', 'ph-plausible', 'ph-iso-check', 'cm-physcalc', 'u-table'];
const TYPED = ['kb-home-fj', 'kb-shift', 'kb-sentences'];

test('homework skills: in the map, valid and checkable at every level', () => {
  const rng = makeRng(13);
  for (const id of NEW) {
    assert.ok(SKILL_BY_ID[id], id);
    for (let level = 1; level <= 5; level++) {
      const keys = new Set();
      for (let i = 0; i < 40; i++) {
        const it = generate(id, level, rng);
        const where = `${id} L${level} ${it.key}`;
        keys.add(it.key);
        for (const b of it.baits) assert.ok(RULE_BY_ID[b], `${where}: bait ${b}`);
        if (it.type === 'answer' && it.checker) assert.equal(CHECKERS[it.checker](it, it.expected).kind, 'done', where);
        if (it.type === 'mcq') {
          assert.equal(it.options.filter((o) => o.correct).length, 1, where);
          assert.equal(new Set(it.options.map((o) => o.html)).size, it.options.length, `${where}: duplicate options`);
        }
        for (const s of [it.prompt, ...(it.options || []).map((o) => o.html)]) assert.ok(!/undefined|NaN|\{\w+\}/.test(String(s)), `${where}: ${s}`);
      }
      assert.ok(keys.size >= 3, `${id} L${level}: only ${keys.size} different items`);
    }
  }
  // The skills of the homework are on the paths of their units.
  assert.ok(unitPath('phys-outils').some((s) => s.id === 'ph-sigfig'));
  assert.ok(unitPath('unites').some((s) => s.id === 'u-table'));
});

test('significant figures: rounded, zeros that count kept, powers of ten when ambiguous', () => {
  assert.equal(sigText(2648.7, 2), '2,6×10^3');
  assert.equal(sigText(7.85, 2), '7,9');
  assert.equal(sigText(0.30449, 2), '0,30');
  assert.equal(sigText(52974, 2), '5,3×10^4');
  assert.equal(sigText(4, 2), '4,0');
});

test('new problems of the homework: the oil drum, the crane, the well pump', () => {
  const rng = makeRng(8);
  for (const id of ['fut', 'grue', 'puits']) {
    const tp = TEMPLATES.find((x) => x.id === id);
    assert.ok(tp, id);
    tp.cases.forEach((cs, i) => {
      const pb = drawProblem(tp, rng, { level: 5, caseIndex: i, nonSI: true });
      assert.ok(Number.isFinite(pb.answerValue) && pb.answerValue > 0, `${id}#${i}`);
    });
  }
  // 300 lb of oil at 920 kg/m³: about 148 L, 39 gallons.
  const drum = TEMPLATES.find((x) => x.id === 'fut');
  const v = (300 * 0.4536) / 920;
  assert.ok(Math.abs(v * 1000 - 148) < 1 && Math.abs(v / 3.785e-3 - 39) < 0.5);
  assert.ok(drum.cases.some((c) => c.answerUnit === 'gal'));
});

test('homework texts are all in English', () => {
  const script = `
    globalThis.window = {};
    const { generate } = await import('./js/content/generators.js');
    const { makeRng } = await import('./js/content/random.js');
    const { LESSONS } = await import('./js/typing/lessons.js');
    const { LAYOUTS, FINGER_NAMES } = await import('./js/typing/layouts.js');
    const { t } = await import('./js/i18n.js');
    const rng = makeRng(5);
    const out = [];
    for (const s of ${JSON.stringify([...NEW, ...TYPED])}) for (let l = 1; l <= 5; l++) for (let i = 0; i < 30; i++) out.push(generate(s, l, rng));
    const { SCENES } = await import('./js/ui/anim.js');
    await import('./js/ui/anim-scenes.js');
    const { SKILLS } = await import('./js/content/skills.js');
    for (const s of SKILLS) if (s.intro?.anim && s.unit !== 'clavier') SCENES[s.intro.anim.id](s.intro.anim, {});
    for (const L of LESSONS) t(L.title);
    for (const L of Object.values(LAYOUTS)) t(L.label);
    for (const f of Object.values(FINGER_NAMES)) t(f);
    console.log(JSON.stringify({ miss: window.hopingoMissing() }));`;
  const { miss } = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', script], { env: { ...process.env, HOPINGO_LANG: 'en' }, maxBuffer: 1 << 28 }).toString());
  // Only sentences (letters and spaces): numbers and formulas stay as they are.
  const french = miss.filter((s) => /\p{L}{4,}\s\p{L}{2,}/u.test(s.replace(/<[^>]*>/g, ' ')));
  assert.deepEqual(french, []);
});

// ---------- the map as a tree, the animated explanations ----------

test('the map: topics hold every skill once; trails go down and never cross', () => {
  const ready = new Set(UNITS.filter((u) => u.ready).map((u) => u.id));
  const all = TOPICS.flatMap((x) => topicSkills(x.id));
  assert.equal(new Set(all).size, all.length, 'a skill in two topics');
  assert.equal(all.length, SKILLS.filter((s) => ready.has(s.unit)).length);
  for (const s of SKILLS) if (ready.has(s.unit)) assert.ok(TOPICS.some((x) => x.id === topicOf(s.id)), s.id);
  assert.equal(topicOf('eq-systems'), 'alglin');
  assert.equal(topicOf('py-print'), 'python');
  assert.ok(!TOPICS.find((x) => x.id === 'python').years && !TOPICS.find((x) => x.id === 'physique').years);
  for (const x of TOPICS) {
    for (const sec of topicSections(x.id)) {
      // Inside a chapter, the order of the trail respects what each stop needs.
      const at = Object.fromEntries(sec.skills.map((id, i) => [id, i]));
      for (const id of sec.skills) for (const q of SKILL_BY_ID[id].prereqs) if (q in at) assert.ok(at[q] < at[id], `${id} before ${q}`);
      const L = trailLayout(sec.skills, { years: x.years });
      assert.equal(L.stops.length, sec.skills.length);
      // Every step goes down: a line that only goes down cannot cross itself.
      L.stops.slice(1).forEach((st, i) => assert.ok(st.y > L.stops[i].y + 80, `${sec.unit.id}: stops too close`));
      for (const st of L.stops) assert.ok(st.x >= 80 && st.x <= 260 && st.y < L.height);
      // Year lines only where the topic follows the school, between two stops.
      if (!x.years) assert.equal(L.marks.length, 0);
      else {
        assert.ok(L.marks.length >= 1);
        L.marks.slice(1).forEach((m, i) => assert.ok(m.year > L.marks[i].year));
        for (const m of L.marks) assert.ok(!L.stops.some((st) => Math.abs(st.y - m.y) < 36), `${sec.unit.id}: year line on a stop`);
      }
      assert.ok(/^M[\d.]+,[\d.]+( C[\d., ]+)*$/.test(trailPath(L.stops)));
    }
  }
  for (const s of SKILLS) assert.ok(bandOf(s.year) <= s.year, s.id);
  // The reduction keeps what blocks: every prerequisite is still reached through the hard ones.
  const reach = (id, seenIds = new Set()) => { for (const p of hardPrereqs(id)) if (!seenIds.has(p)) { seenIds.add(p); reach(p, seenIds); } return seenIds; };
  for (const s of SKILLS.filter((x) => x.year < 13)) {
    const r = reach(s.id);
    for (const p of s.prereqs) assert.ok(r.has(p), `${s.id} lost ${p}`);
    assert.ok(hardPrereqs(s.id).every((p) => s.prereqs.includes(p)));
  }
  assert.deepEqual(hardPrereqs('frac-read'), []);
});

test('animated explanations: every film named by a skill exists, items give their own numbers', async () => {
  const { SCENES, hasScene } = await import('../js/ui/anim.js');
  const { animForItem } = await import('../js/ui/anim-scenes.js');
  const withFilm = SKILLS.filter((s) => s.intro?.anim && s.unit !== 'clavier');
  assert.ok(withFilm.length >= 30);
  for (const s of withFilm) {
    assert.ok(hasScene(s.intro.anim), `${s.id}: ${s.intro.anim.id}`);
    // The scene builds (no DOM needed before setup), with captions for every step.
    const scene = SCENES[s.intro.anim.id](s.intro.anim, {});
    assert.ok(scene.steps.length >= 3, s.id);
    for (const st of scene.steps) assert.ok(st.say && !/undefined|NaN|\{\w+\}/.test(st.say), `${s.id}: ${st.say}`);
  }
  for (const id of ['frac-read', 'frac-equiv', 'frac-simplify', 'frac-add-any', 'frac-mul', 'frac-div', 'tab-678', 'rel-add', 'pow-def', 'lit-expand1', 'eq-two-step', 'u-area', 'geo-pythagore']) assert.ok(SKILL_BY_ID[id].intro.anim, id);
  assert.deepEqual(animForItem({ type: 'steps', expr: '1/2+1/3' }), { id: 'frac-add', a: 1, b: 2, c: 1, d: 3, sub: false });
  assert.deepEqual(animForItem({ type: 'steps', expr: '2/3×1/4' }), { id: 'frac-mul', a: 2, b: 3, c: 1, d: 4 });
  assert.deepEqual(animForItem({ type: 'fact', fact: 'mul:6x7' }), { id: 'mul-array', a: 6, b: 7 });
  assert.equal(animForItem({ type: 'fact', fact: 'div:56:8' }).b, 7);
  assert.equal(animForItem({ type: 'steps', expr: '5/3+7/4' }), null);
  assert.equal(animForItem({ type: 'mcq' }), null);
});
