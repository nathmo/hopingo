// The Python chapter: the interpreter's additions, the simulated terminal,
// the judges, every skill at its five levels, the path (elective skills),
// the films, and the English texts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { SKILLS, SKILL_BY_ID, UNITS, unitPath } from '../js/content/skills.js';
import { generate } from '../js/content/generators.js';
import { makeRng } from '../js/content/random.js';
import { runProgram } from '../js/py/index.js';
import { makeShell, checkGoal } from '../js/shell/sim.js';
import { judgeProgram, judgeOutput, sameOutput } from '../js/judges/pyprog.js';
import { checkCodeItem } from '../js/judges/code.js';
import { PY_SKILLS, PY_POOLS } from '../js/content/python/index.js';
import { RULE_BY_ID } from '../js/math/malrules.js';
import { newProfileData } from '../js/engine/rewards.js';
import { Skim, placementPlan } from '../js/engine/placement.js';
import { adoptNewSkills, applyPlacement, applyUnitPlacement, nextFocus, isUnlocked } from '../js/engine/learner.js';
import { SCENES } from '../js/ui/anim.js';
import { animForItem } from '../js/ui/anim-scenes.js';

const out = (src, opts) => runProgram(src, opts).output;
const profile = (year) => ({ id: 'p', name: 'T', year, track: 'unknown', createdAt: 0, ...newProfileData(), placement: { done: false } });

// ---------- interpreter ----------

test('input, conversions and f-strings', () => {
  const r = runProgram('n = int(input("Âge ? "))\nprint(f"Dans 10 ans : {n + 10} ans")', { stdin: ['13'] });
  assert.ok(r.ok);
  assert.deepEqual(r.output, ['Âge ? 13', 'Dans 10 ans : 23 ans']);
  // No more typed lines: the program waits, question on screen.
  const w = runProgram('a = input("A ? ")\nb = input("B ? ")', { stdin: ['x'] });
  assert.equal(w.error.kind, 'input');
  assert.equal(w.pending, 'B ? ');
  assert.deepEqual(out('print(f"{3.14159:.2f} {{x}}")'), ['3.14 {x}']);
  assert.deepEqual(out('print(1, 2, sep="-", end="!")\nprint(3)'), ['1-2!3']);
});

test('modules: math, random, time, dir, help, from-import, a student file', () => {
  assert.deepEqual(out('import math\nprint(math.sqrt(16), math.floor(2.7))'), ['4.0 2']);
  assert.deepEqual(out('from math import sqrt\nprint(sqrt(9))'), ['3.0']);
  assert.deepEqual(out('import math\nprint("sqrt" in dir(math), "pi" in dir(math))'), ['True True']);
  assert.ok(out('import random\nhelp(random.randint)').join(' ').includes('randint'));
  const dice = out('import random\nfor i in range(50):\n    print(random.randint(1, 6))', { seed: 3 }).map(Number);
  assert.ok(dice.every((d) => d >= 1 && d <= 6) && new Set(dice).size > 3);
  assert.deepEqual(out('import random\nprint(random.randint(1, 100))', { seed: 5 }), out('import random\nprint(random.randint(1, 100))', { seed: 5 }));
  // The clock is virtual: sleep costs nothing and moves it.
  assert.deepEqual(out('import time\na = time.time()\ntime.sleep(3)\nprint(round(time.time() - a))'), ['3']);
  const files = { 'outils.py': 'def double(x):\n    return x * 2\n' };
  assert.deepEqual(out('import outils\nprint(outils.double(21))', { files }), ['42']);
  assert.deepEqual(out('from outils import double\nprint(double(4))', { files }), ['8']);
  assert.match(runProgram('import outil', { files }).error.message, /n'existe pas ici/);
  assert.match(runProgram('print(math.pi)').error.message, /math/);
});

test('text methods, lists, and the trace', () => {
  assert.deepEqual(out('m = "banane"\nprint(m.upper(), m.count("a"), m.replace("a", "o"), m[::-1])'), ['BANANE 2 bonone enanab']);
  assert.deepEqual(out('L = [3, 1]\nL.append(5)\nprint(L, sum(L), max(L), len(L))'), ['[3, 1, 5] 9 5 3']);
  const r = runProgram('t = 0\nfor i in range(1, 3):\n    t = t + i\nprint(t)', { trace: true });
  assert.deepEqual(r.trace.map((s) => s.line), [1, 2, 3, 2, 3, 4]);
  assert.equal(r.trace.at(-1).vars.find((v) => v.name === 't').value, '3');
  assert.deepEqual(r.trace.at(-1).out, ['3']);
  assert.equal(runProgram('while True:\n    pass', { maxSteps: 5000 }).error.kind, 'limit');
});

// ---------- terminal ----------

test('the shell: moving, files, running a program that asks', () => {
  const sh = makeShell({ files: { '/home/eleve/projets/': null, '/home/eleve/projets/quiz.py': 'r = input("Capitale ? ")\nif r == "Berne":\n    print("Juste")\nelse:\n    print("Faux")\n' } });
  assert.deepEqual(sh.run('pwd').out, ['/home/eleve']);
  assert.deepEqual(sh.run('ls').out, ['projets/']);
  assert.ok(sh.run('python3 quiz.py').out.join(' ').includes('No such file'));
  sh.run('cd projets');
  assert.equal(sh.cwd, '/home/eleve/projets');
  const ask = sh.run('python3 quiz.py');
  assert.ok(ask.waiting);
  assert.equal(ask.pending, 'Capitale ? ');
  const end = sh.feed('Berne');
  assert.ok(!end.waiting);
  assert.ok(end.out.includes('Juste'));
  assert.ok(checkGoal(sh, { cwd: '~/projets', ran: '~/projets/quiz.py', output: 'Juste', used: ['ls'] }).every((g) => g.ok));
  sh.run('mkdir a'); sh.run('touch a/x.py'); sh.run('cp a/x.py a/y.py'); sh.run('mv a/y.py z.py'); sh.run('rm a/x.py');
  assert.ok(sh.exists('/home/eleve/projets/z.py') && !sh.exists('/home/eleve/projets/a/x.py') && sh.isDir('/home/eleve/projets/a'));
  sh.run('echo print("Salut") > s.py');
  assert.deepEqual(sh.run('python3 s.py').out, ['Salut']);
  assert.equal(sh.complete('python3 qu').line.trim(), 'python3 quiz.py');
  assert.match(sh.run('py s.py').out[0], /python3/);
  // A program with a mistake: a traceback like Python's.
  sh.run('echo print(x) > bug.py');
  const tb = sh.run('python3 bug.py').out.join('\n');
  assert.match(tb, /Traceback/); assert.match(tb, /line 1/); assert.match(tb, /NameError/);
});

// ---------- judges ----------

test('judging a program by what it prints', () => {
  const tests = [{ stdin: ['4'], stdout: '8' }, { stdin: ['10'], stdout: '20' }];
  assert.ok(judgeProgram('n = int(input("? "))\nprint(n * 2)', tests).ok);
  assert.ok(!judgeProgram('n = input("? ")\nprint(n * 2)', tests).ok);
  assert.ok(!judgeProgram('print(8)', tests).ok);
  assert.ok(!judgeProgram('print(', tests).ok);
  assert.ok(judgeProgram('def f(n):\n    return n + 1', [{ expr: 'f(2)', expect: '3' }]).ok);
  assert.ok(sameOutput(['Bonjour  léa !'], ['bonjour Léa']));
  assert.ok(!sameOutput(['12'], ['21']));
  assert.ok(judgeOutput({ expected: ['1', '2'] }, '1\n2\n'));
  assert.ok(!judgeOutput({ expected: ['1', '2'] }, '1 2'));
});

// ---------- content ----------

test('every Python skill has a generator; all five levels build sound items', () => {
  assert.equal(PY_SKILLS.length, 23);
  assert.deepEqual(Object.keys(PY_POOLS).sort(), PY_SKILLS.map((s) => s.id).sort());
  const types = new Set();
  for (const s of PY_SKILLS) {
    const rng = makeRng(17);
    for (let level = 1; level <= 5; level++) {
      for (let k = 0; k < 12; k++) {
        const it = generate(s.id, level, rng);
        const where = `${s.id} L${level} ${it.type}`;
        types.add(it.type);
        assert.equal(it.skill, s.id, where);
        assert.ok(it.prompt && it.key, where);
        assert.ok(!/undefined|NaN|\[object/.test(JSON.stringify(it)), `${where}: ${it.key}`);
        for (const r of it.rules || []) assert.ok(RULE_BY_ID[r], `${where}: rule ${r}`);
        if (it.type === 'mcq') {
          assert.equal(it.options.filter((o) => o.correct).length, 1, where);
          assert.equal(new Set(it.options.map((o) => o.html)).size, it.options.length, `${where}: twin options`);
          for (const o of it.options) if (o.rule) assert.ok(RULE_BY_ID[o.rule], `${where}: rule ${o.rule}`);
        } else if (it.type === 'pyprog') {
          const files = it.files || {};
          assert.ok(judgeProgram(it.solutionSource, it.tests, { files }).ok, `${where}: the solution fails`);
          assert.ok(!judgeProgram(it.starter || 'pass', it.tests, { files }).ok, `${where}: the starter passes`);
        } else if (it.type === 'code') {
          const c = checkCodeItem(it);
          assert.ok(c.ok, `${where}: ${c.why}`);
        } else if (it.type === 'pyout') {
          assert.ok(judgeOutput(it, it.expected.join('\n')), where);
        } else if (it.type === 'pyline') {
          assert.ok((it.source.split('\n')[it.line - 1] || '').trim(), where);
        } else if (it.type === 'shell') {
          const fs = Object.fromEntries(Object.entries(it.fs).map(([p, v]) => [p.startsWith('/') ? p : `/home/eleve/${p}`, v]));
          const sh = makeShell({ files: fs, cwd: it.cwd ? `/home/eleve/${it.cwd}`.replace(/\/$/, '') : '/home/eleve' });
          assert.ok(!checkGoal(sh, it.goal).every((g) => g.ok), `${where}: goal met at the start`);
          for (const c of it.commands) {
            const [cmd, typed] = c.split(' <<< ');
            sh.run(cmd);
            for (const line of (typed || '').split('|').filter(Boolean)) sh.feed(line);
          }
          assert.ok(checkGoal(sh, it.goal).every((g) => g.ok), `${where}: the commands do not reach the goal`);
        } else assert.fail(`${where}: unexpected type`);
      }
    }
  }
  for (const ty of ['mcq', 'pyout', 'pyline', 'pyprog', 'code', 'shell']) assert.ok(types.has(ty), ty);
});

test('the chapter on the map: prerequisites, films, the Windows card', () => {
  const unit = UNITS.find((u) => u.id === 'python');
  assert.ok(unit && unit.ready && !unit.optional);
  assert.equal(unitPath('python').length, 23);
  for (const s of PY_SKILLS) {
    assert.ok(s.elective && !s.optional && s.year === 9, s.id);
    for (const p of s.prereqs) assert.ok(SKILL_BY_ID[p].unit === 'python', `${s.id} needs ${p}`);
    if (s.intro.anim) assert.ok(SCENES[s.intro.anim.id], `${s.id}: film ${s.intro.anim.id}`);
  }
  // Problems first: a program that asks and decides comes within six steps.
  const order = unitPath('python').map((s) => s.id);
  assert.ok(order.indexOf('py-if') < order.indexOf('py-for'));
  assert.ok(order.indexOf('py-import') < order.indexOf('py-def'));
  for (const id of ['sh-nav', 'sh-files', 'sh-run']) assert.match(SKILL_BY_ID[id].intro.rule, /PowerShell/);
  assert.match(SKILL_BY_ID['py-modules'].intro.rule, /dir\(math\)/);
});

test('films: a traced program, import, the folder tree', () => {
  const it = generate('py-for', 2, makeRng(4));
  const spec = animForItem(it);
  assert.equal(spec.id, 'py-trace');
  const scene = SCENES['py-trace'](spec);
  assert.ok(scene.steps.length >= 3 && scene.steps.every((s) => s.say && typeof s.run === 'function'));
  const loop = SCENES['py-trace']({ src: 'for i in range(40):\n    print(i)' });
  assert.ok(loop.steps.length <= 18);
  assert.equal(SCENES['py-import']({}).steps.length, 5);
  assert.ok(SCENES['sh-tree']({}).steps.length >= 5);
});

// ---------- the path ----------

test('Python is never assumed known, and joins the path', () => {
  const first = SKILLS.findIndex((s) => s.elective);
  assert.ok(SKILLS.slice(first).every((s) => s.elective || s.optional), 'elective skills come after the school and university ones');
  for (const year of [9, 11, 12, 14]) {
    const p = profile(year);
    for (const seg of placementPlan(p)) assert.ok(seg.order.every((id) => !SKILL_BY_ID[id].elective), `${year}: placement asks Python`);
    const skim = new Skim(p, makeRng(2));
    let item;
    while ((item = skim.next())) skim.answer(item, { correct: true, slow: false });
    skim.finish();
    for (const s of PY_SKILLS) assert.ok(!p.skills[s.id]?.testedOut && !p.skills[s.id]?.mastered, `${year}: ${s.id} counted as known`);
  }
  // A profile from before the chapter existed.
  const old = profile(11);
  applyPlacement(old, 200);
  for (const s of PY_SKILLS) delete old.skills[s.id];
  assert.ok(adoptNewSkills(old));
  assert.ok(PY_SKILLS.every((s) => !old.skills[s.id].mastered));
  assert.ok(isUnlocked(old, 'py-print') && isUnlocked(old, 'sh-nav') && !isUnlocked(old, 'py-for'));
  // Its own entry test does count.
  applyUnitPlacement(old, 'python', 3);
  assert.ok(old.skills['py-print'].testedOut && old.skills['py-vars'].testedOut && !old.skills['py-input']?.testedOut);
  // A student who knows all the maths of the app is led to Python.
  const done = profile(11);
  applyPlacement(done, SKILLS.length);
  assert.equal(SKILL_BY_ID[nextFocus(done)].unit, 'python');
  // A 7H student is not: it is a 9H chapter (open from the map).
  const young = profile(7);
  applyPlacement(young, 0);
  const seen = new Set();
  for (let k = 0; k < 6; k++) { const id = nextFocus(young); seen.add(SKILL_BY_ID[id].unit); young.skills[id].attempts = 1; young.skills[id].lastSeen = k + 1; }
  assert.ok(!seen.has('python'));
});

// ---------- English ----------

test('English: catalogue, questions and films have their texts', () => {
  const script = `
    const { SKILLS } = await import('./js/content/skills.js');
    const { generate } = await import('./js/content/generators.js');
    const { makeRng } = await import('./js/content/random.js');
    const { SCENES } = await import('./js/ui/anim.js');
    await import('./js/ui/anim-scenes.js');
    const { PY_SKILLS } = await import('./js/content/python/index.js');
    const { CATALOG } = await import('./js/i18n/en/index.js');
    const bad = [];
    const FRENCH = [' est ', ' une ', ' des ', ' le ', ' les ', 'Écris', 'devrait', ' qui ', ' puis '];
    const strip = (s) => String(s ?? '').replace(/<pre[\\s\\S]*?<\\/pre>/g, ' ').replace(/<code[\\s\\S]*?<\\/code>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/[«“][^»”]*[»”]/g, ' ');
    const check = (what, text) => { const s = strip(text); for (const w of FRENCH) if (s.includes(w)) { bad.push(what + ' has «' + w + '»: ' + s.slice(0, 90)); break; } };
    const EN = new Set(Object.values(CATALOG));
    for (const s of PY_SKILLS) for (const f of [s.title, s.desc, s.intro.rule]) if (!EN.has(f)) bad.push('catalogue ' + s.id);
    const rng = makeRng(5);
    for (const s of SKILLS.filter((x) => x.unit === 'python')) {
      check(s.id + ' title', s.title); check(s.id + ' rule', s.intro.rule);
      for (let level = 1; level <= 5; level++) for (let k = 0; k < 10; k++) {
        const it = generate(s.id, level, rng);
        check(s.id + ' L' + level + ' prompt', it.prompt);
        check(s.id + ' L' + level + ' why', it.why || '');
        if (it.hint) check(s.id + ' hint', it.hint);
      }
    }
    for (const id of ['py-import', 'sh-tree']) for (const st of SCENES[id]({}).steps) check(id, st.say);
    for (const st of SCENES['py-trace']({ src: 'n = 2\\nif n > 1:\\n    print(n)' }).steps) check('py-trace', st.say);
    console.log(JSON.stringify(bad));`;
  const res = execFileSync(process.execPath, ['--input-type=module', '-e', script], { env: { ...process.env, HOPINGO_LANG: 'en' }, cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8' });
  assert.deepEqual(JSON.parse(res.trim().split('\n').at(-1)), []);
});
