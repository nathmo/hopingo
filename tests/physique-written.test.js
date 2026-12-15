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
