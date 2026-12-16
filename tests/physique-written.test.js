// A written physics solution in six steps (js/physics/written.js), judged
// line by line through the steps of an answer (js/judges/steps.js).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StepChain } from '../js/judges/steps.js';
import { GEN } from '../js/content/physique/energie.js';
import { layoutChars, MathModel } from '../js/ui/keypad.js';

const cement = (mode) => ({
  type: 'answer', level: 1, value: 35, suffix: 'kg', checker: 'phys', minSig: 2, physTraps: [{ value: 0.035, rule: 'ph_not_si' }],
  phys: { find: 'm', unit: 'kg', formulas: ['E_p = m g h'], data: { E_p: 4200, g: 10, h: 12 }, iso: 'm = E_p/(g h)', mode },
});

test('the six steps of the cement bag, as a student writes them', () => {
  const ch = new StepChain(cement('guide'));
  const go = (l) => ch.submit(l);
  assert.equal(go('E=mgh').kind, 'ok');
  assert.match(go('E/gh=m').message, /parenthèses/);
  assert.equal(go('E/(gh)=m').kind, 'ok');
  // A later step waits in guided mode.
  assert.match(go('4200 [J]/(10[m/s^2]*12 [m])').message, /D'abord/);
  assert.equal(go('[J]/([m/s^2]*[m])=[m/s^2*Kg*m]/([m/s^2]*[m]) = Kg').kind, 'ok');
  assert.equal(go('4000/(10*10) ≈ 40').kind, 'ok');
  const n = go('4200 [J]/(10[m/s^2]*12 [m])');
  assert.equal(n.kind, 'ok');
  assert.ok(Math.abs(n.display.value - 35) < 1e-9);
  assert.equal(n.display.coherent, true);
  assert.deepEqual(ch.missing(), []);
  assert.equal(go('m = 35 kg').kind, 'ok');
  assert.equal(ch.answerText(), '35');
});

test('the calculator result waits for an estimate', () => {
  const ch = new StepChain(cement('free'));
  const n = ch.submit('m = 4,2 [kJ]/(10 [N/kg] · 12 [m])');
  assert.equal(n.kind, 'ok');
  assert.equal(n.display, undefined);
  assert.match(n.message, /estimation/);
  const e = ch.submit('4000/(10 · 10) ≈ 40');
  assert.equal(e.kind, 'ok');
  assert.ok(e.display);
});

test('mistakes are named', () => {
  const ch = new StepChain(cement('free'));
  assert.equal(ch.submit('m = g h/E').rule, 'ph_iso_flip');
  assert.equal(ch.submit('4,2 [J]/(10 [m/s^2] · 12 [m])').rule, 'ph_not_si');
  assert.equal(ch.submit('[J]/([N/kg]·[m]) = J').kind, 'wrong');
  assert.equal(ch.submit('4000/(10 · 10) ≈ 400').kind, 'wrong');
  assert.equal(ch.submit('m = 35 m').kind, 'wrong');
  assert.match(ch.submit('m = 4200/(g · 12)').message, /lettres/);
});

test('every energy item with data can be solved in writing', () => {
  let seed = 3;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const rng = { int: (a, b) => a + Math.floor(r() * (b - a + 1)), chance: (p) => r() < p, pick: (a) => a[Math.floor(r() * a.length)], shuffle: (a) => [...a] };
  let n = 0;
  for (const sk of ['ph-ep', 'ph-ec', 'ph-work']) {
    for (let lv = 1; lv <= 5; lv++) {
      for (let k = 0; k < 15; k++) {
        const it = GEN[sk](lv, rng);
        if (!it.phys) continue;
        n += 1;
        it.phys.mode = 'free';
        const ch = new StepChain(it);
        for (const l of [...new Set([it.phys.formulas[0], it.phys.iso])]) assert.equal(ch.submit(l).kind, 'ok', `${it.prompt} ${l}`);
        assert.equal(ch.submit(`${it.phys.find} = ${String(it.value).replace('.', ',')} ${it.phys.unit}`).kind, 'ok', it.prompt);
      }
    }
  }
  assert.ok(n > 100);
});

test('units in brackets group under a fraction bar', () => {
  const m = new MathModel();
  m.set('');
  for (const k of ['4', '2', '[]', 'J']) m.pressKey(k);
  assert.equal(m.value, '42[J]');
  const L = layoutChars([...'[J]/[m]']);
  assert.equal(L.items.length, 1);
  assert.equal(L.items[0].k, 'frac');
  // Intervals are not units.
  assert.ok(layoutChars([...']0 ; 1[']).items.length > 1);
});

const seeded = (seed) => {
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  return { int: (a, b) => a + Math.floor(r() * (b - a + 1)), chance: (p) => r() < p, pick: (a) => a[Math.floor(r() * a.length)], shuffle: (a) => [...a] };
};
// A number as the keypad types it, without « e » notation.
const typedNum = (v) => { const [a, b] = Number(v).toExponential(10).split('e'); return `${String(Number(a)).replace('.', ',')}×10^(${Number(b)})`; };

test('every energy question with data: formulas, isolation, numbers and result are accepted', async () => {
  const { physProblem, canWrite } = await import('../js/physics/written.js');
  const rng = seeded(11);
  let n = 0;
  for (const sk of Object.keys(GEN)) {
    for (let lv = 1; lv <= 5; lv++) {
      for (let k = 0; k < 12; k++) {
        const it = GEN[sk](lv, rng);
        if (it.type !== 'answer' || !it.phys) continue;
        assert.ok(canWrite(it));
        n += 1;
        const pb = physProblem(it);
        it.phys.mode = 'free';
        const ch = new StepChain(it);
        const env = { ...pb.data, ...pb.values };
        const rhs = it.phys.iso.split('=').slice(1).join('=');
        const numbers = rhs.replace(/Δ?[A-Za-zηρ](?:_[A-Za-z0-9]+)?/gu, (x) => (x in env ? `(${typedNum(env[x])})` : x));
        for (const l of [...new Set([...it.phys.formulas, it.phys.iso]), numbers, `${it.phys.find} = ${String(it.value).replace('.', ',')} ${it.phys.unit}`]) {
          const v = ch.submit(l);
          assert.ok(v.kind === 'ok' || v.kind === 'same', `${it.key} « ${l} » → ${v.kind} ${v.message}`);
        }
      }
    }
  }
  assert.ok(n > 400, `${n}`);
});

test('a chain: the energy of the cooktop, then the time of the bulb', () => {
  let it;
  do { it = GEN['ph-elec-energy'](5, { int: (a) => a, chance: () => false, pick: (a) => a[a.length - 1], shuffle: (a) => a }); } while (!it.key.includes('same'));
  assert.equal(it.value, 120);
  it.phys.mode = 'guide';
  const ch = new StepChain(it);
  for (const l of ['E = P_1 t_1', 't_2 = E/P_2', '[J]/[W] = [W·s]/[W] = s', 'E = 3000 [W]·60 [s]', 'E = 180 000 J', '200000/30 ≈ 7000']) assert.equal(ch.submit(l).kind, 'ok', l);
  const n = ch.submit('t_2 = 3 [kW]·1 [min]/25 [W]');
  assert.equal(n.kind, 'ok');
  assert.equal(Math.round(n.display.value), 120);
  assert.equal(ch.submit('t_2 = 2 h').kind, 'ok');
  assert.equal(ch.answerText(), '120');
  assert.equal(ch.submit('E = 3000 [W]·1 [s]').kind, 'wrong');
});

test('a question without data: lines that reach the answer are checked, the others stay as draft', () => {
  let it;
  let n = 0;
  do { it = GEN['ph-elec-energy'](3, { int: (a) => (n++ % 3 === 0 ? 1 : a), chance: () => false, pick: (a) => a[0], shuffle: (a) => a }); } while (!it.key.includes('WhJ'));
  assert.equal(it.phys, undefined);
  const ch = new StepChain(it);
  assert.equal(ch.submit('E = P t').kind, 'draft');
  assert.equal(ch.submit('1 Wh = 3600 J').kind, 'ok');
  assert.equal(ch.submit('200 × 3600').kind, 'ok');
  assert.equal(ch.submit('E = 720 000 J').kind, 'ok');
  assert.equal(ch.answerText(), '720000');
});

test('tools and ranges: every typed question takes checked lines', async () => {
  const { GEN: G1 } = await import('../js/content/physique/outils.js');
  const { GEN: G2 } = await import('../js/content/physique/incertitudes.js');
  const { canWrite } = await import('../js/physics/written.js');
  const rng = seeded(3);
  for (const [sk, gen] of [...Object.entries(G1), ...Object.entries(G2)]) {
    for (let lv = 1; lv <= 5; lv++) {
      for (let k = 0; k < 8; k++) {
        const it = gen(lv, rng);
        if (it.type === 'answer') assert.ok(canWrite(it), `${sk} ${lv} ${it.key}`);
      }
    }
  }
});

test('isolating a letter: two steps, each line still true', async () => {
  const { GEN: G1 } = await import('../js/content/physique/outils.js');
  const rng = seeded(7);
  let it;
  do { it = G1['ph-isolate'](1, rng); } while (!(it.variable === 'v' && it.target === 'P/F'));
  const ch = new StepChain(it);
  assert.deepEqual(ch.spec.state.steps, ['formule', 'isoler']);
  assert.equal(ch.submit('P = F v').kind, 'ok');
  assert.equal(ch.submit('v = P F').kind, 'wrong');
  assert.equal(ch.submit('v = P/F').kind, 'ok');
  assert.deepEqual(ch.missing(), []);
  assert.equal(ch.answerText(), 'v = P/F');
});

test('a unit in base units: a chain of units', async () => {
  const { GEN: G1 } = await import('../js/content/physique/outils.js');
  const { checkPhysUnit } = await import('../js/physics/checker.js');
  const rng = seeded(7);
  let it;
  do { it = G1['ph-base-units'](2, rng); } while (!(it.type === 'answer' && it.unit === 'W'));
  const ch = new StepChain(it);
  assert.equal(ch.submit('W = J/s').kind, 'ok');
  assert.equal(ch.submit('J/s = N·m').kind, 'wrong');
  assert.equal(ch.submit('W = N·m/s = kg·m^2/s^3').kind, 'ok');
  assert.equal(checkPhysUnit(it, ch.answerText()).kind, 'done');
});

test('a calculation line is true or false; a range takes its ends', async () => {
  const { GEN: G2 } = await import('../js/content/physique/incertitudes.js');
  const rng = seeded(7);
  let it;
  do { it = G2['rg-digits'](2, rng); } while (it.type !== 'answer');
  const ch = new StepChain(it);
  assert.equal(ch.submit('3,892 − 3,784 = 0,108').kind, 'ok');
  assert.equal(ch.submit('3,892 − 3,784 = 0,12').kind, 'wrong');
  assert.equal(ch.submit('60 × 3600 = 200 000').kind, 'wrong');
  let r;
  do { r = G2['rg-compute'](1, rng); } while (!/m g h/.test(r.phys.formulas[0]));
  const c = new StepChain(r);
  const m = r.phys.data.m;
  assert.equal(c.submit(`m = ${String(m).replace('.', ',')} kg`).kind, 'ok');
  const other = c.submit(`m = ${String(m + (m === Math.max(m, 0) ? 1 : -1)).replace('.', ',')} kg`);
  assert.equal(other.kind, 'wrong');
  assert.equal(other.rule, 'rg_same_ends');
});
