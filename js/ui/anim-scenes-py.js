// Films of the Python course (player: js/ui/anim.js).
//   py-trace   a program run line by line: the line being run, the
//              variables as boxes, what the terminal shows. The steps are
//              not written by hand: the interpreter records them.
//   py-import  what « import math » does: a file of code, brought in.
//   sh-tree    the folders as a tree, and the terminal moving in it.

import { defineScene, C, W } from './anim.js';
import { runProgram } from '../py/index.js';
import { t } from '../i18n.js';

const MONO = 'ui-monospace, Menlo, Consolas, monospace';
const nb = (s) => String(s).replace(/ /g, ' ');
const b = (s) => `<b>${s}</b>`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// What a line does, in a sentence.
function caption(src, step, next, stdinUsed) {
  const line = (src[step.line - 1] || '').trim();
  const n = step.line;
  const val = (name) => step.vars.find((v) => v.name === name)?.value;
  let m;
  if (/^(if|elif)\b/.test(line)) {
    const yes = next && next.line === n + 1;
    return t('Ligne {n} : Python teste la condition. Elle est {v} : {then}.', { n, v: b(yes ? t('vraie') : t('fausse')), then: yes ? t('il entre dans le bloc décalé') : t('il saute le bloc décalé') });
  }
  if ((m = /^for\s+(\w+)\s+in\b/.exec(line))) return t('Ligne {n} : un nouveau tour de boucle. {x} prend la valeur {v}.', { n, x: b(m[1]), v: b(esc(val(m[1]) ?? '?')) });
  if (/^while\b/.test(line)) return t('Ligne {n} : la condition du while est vraie : encore un tour.', { n });
  if (/^(import|from)\b/.test(line)) return t('Ligne {n} : Python va chercher le module (un fichier de code déjà écrit) et le rend disponible.', { n });
  if (/^def\b/.test(line)) return t('Ligne {n} : la fonction est fabriquée et reçoit son nom. Son code n\'est pas encore exécuté.', { n });
  if (/^return\b/.test(line)) return t('Ligne {n} : return renvoie la valeur à l\'endroit de l\'appel.', { n });
  if (/\binput\(/.test(line)) {
    m = /^(\w+)\s*=/.exec(line);
    return m ? t('Ligne {n} : input attend le clavier. On tape « {k} » : {x} reçoit {v}.', { n, k: esc(stdinUsed ?? ''), x: b(m[1]), v: b(esc(val(m[1]) ?? '')) })
      : t('Ligne {n} : input attend le clavier. On tape « {k} ».', { n, k: esc(stdinUsed ?? '') });
  }
  if ((m = /^(\w+)\s*(?:[+\-*/]?=)(?!=)/.exec(line))) return t('Ligne {n} : Python calcule ce qui est à droite du =, puis range le résultat dans la boîte {x} : {v}.', { n, x: b(m[1]), v: b(esc(val(m[1]) ?? '')) });
  if (/^print\(/.test(line)) return t('Ligne {n} : print écrit dans le terminal.', { n });
  return t('Ligne {n} : Python exécute cette ligne.', { n });
}

defineScene('py-trace', ({ src = 'x = 1\nprint(x)', stdin = [], files = {} }) => {
  const lines = String(src).replace(/\n$/, '').split('\n');
  const r = runProgram(src, { stdin, files, seed: 7, trace: true, maxSteps: 20000 });
  let log = r.trace || [];
  // A long run (a loop): the first steps, then the last one.
  const cut = log.length > 18;
  if (cut) log = [...log.slice(0, 16), log[log.length - 1]];
  if (!log.length) return null;
  const names = [];
  for (const s of log) for (const v of s.vars) if (v.kind !== 'func' || true) if (!names.includes(v.name)) names.push(v.name);
  const shown = names.slice(0, 6);
  const LH = 15;
  const codeH = lines.length * LH + 14;
  const maxOut = Math.min(6, Math.max(1, ...log.map((s) => s.out.length)));
  const top = Math.max(codeH, shown.length * 30 + 26) + 8;
  const H = top + 22 + maxOut * 14 + 10;
  const err = !r.ok && r.error.kind !== 'input' ? r.error : null;
  let bar; let boxes; let outT; let inputs = 0;
  // Which typed line each step used: count the input() lines run so far.
  const used = log.map((s) => (/\binput\(/.test(lines[s.line - 1] || '') ? stdin[inputs++] : null));
  const scene = {
    h: H,
    setup(S) {
      S.el('rect', { x: 6, y: 6, width: 196, height: codeH, rx: 8, fill: '#11131f' });
      bar = S.el('rect', { x: 8, y: 9, width: 192, height: LH, rx: 4, fill: C.violet, opacity: 0 });
      lines.forEach((l, i) => {
        S.text(20, 17 + i * LH, String(i + 1), { 'font-size': 9, fill: C.dim, 'font-family': MONO, 'text-anchor': 'end' });
        S.text(26, 17 + i * LH, nb(l.length > 27 ? `${l.slice(0, 26)}…` : l), { 'font-size': 10.5, fill: C.ink, 'font-family': MONO, 'text-anchor': 'start' });
      });
      S.text(280, 14, t('les variables'), { 'font-size': 10, fill: C.dim });
      boxes = {};
      shown.forEach((name, i) => {
        const g = S.el('g', { opacity: 0 });
        const y = 24 + i * 30;
        S.el('rect', { x: 212, y, width: 142, height: 24, rx: 6, fill: '#262a44', stroke: C.blue, 'stroke-width': 1.5 }, g);
        S.text(218, y + 12, name.length > 9 ? `${name.slice(0, 8)}…` : name, { 'font-size': 10.5, fill: C.blue, 'font-family': MONO, 'text-anchor': 'start' }, g);
        const v = S.text(348, y + 12, '', { 'font-size': 11, fill: C.yellow, 'font-family': MONO, 'text-anchor': 'end', 'font-weight': 700 }, g);
        boxes[name] = { g, v, value: null };
      });
      S.el('rect', { x: 6, y: top, width: W - 12, height: H - top - 6, rx: 8, fill: '#000' });
      S.text(14, top + 10, t('terminal'), { 'font-size': 9, fill: C.dim, 'text-anchor': 'start' });
      outT = Array.from({ length: maxOut }, (_, i) => S.text(14, top + 24 + i * 14, '', { 'font-size': 10.5, fill: C.green, 'font-family': MONO, 'text-anchor': 'start' }));
    },
    steps: log.map((step, k) => ({
      say: (cut && k === log.length - 1 ? `${t('… et ainsi de suite, jusqu\'à la fin.')} ` : '') + caption(lines, step, log[k + 1], used[k])
        + (k === log.length - 1 && err ? ` ${t('Puis le programme s\'arrête sur une erreur : {m}', { m: esc(err.message) })}` : ''),
      async run(S) {
        await S.to(bar, { y: 9 + (step.line - 1) * LH, opacity: 0.55 }, 260);
        for (const v of step.vars) {
          const box = boxes[v.name];
          if (!box) continue;
          if (box.value !== v.value) {
            S.say(box.v, v.value.length > 13 ? `${v.value.slice(0, 12)}…` : v.value);
            box.value = v.value;
            box.v.setAttribute('fill', C.yellow);
            await S.show(box.g, 250);
          } else box.v.setAttribute('fill', C.ink);
        }
        const out = step.out.slice(-maxOut);
        outT.forEach((el, i) => S.say(el, out[i] !== undefined ? nb(out[i].length > 46 ? `${out[i].slice(0, 45)}…` : out[i]) : ''));
        await S.wait(200);
      },
    })),
  };
  return scene;
});

// ---------- import ----------

defineScene('py-import', ({ module: mod = 'math', call = 'math.sqrt(16)', result = '4.0', names = ['sqrt', 'pi', 'floor', 'ceil', 'sin', 'cos', '…'], pick = 'sqrt', own = false }) => {
  let file; let link; let label; let hit; let res; let list;
  return {
    h: 230,
    setup(S) {
      // The program.
      S.el('rect', { x: 10, y: 14, width: 168, height: 96, rx: 8, fill: '#11131f', stroke: C.line, 'stroke-width': 1.2 });
      S.text(18, 26, 'programme.py', { 'font-size': 9.5, fill: C.dim, 'text-anchor': 'start' });
      S.text(18, 48, `import ${mod}`, { 'font-size': 11, fill: C.ink, 'font-family': MONO, 'text-anchor': 'start' });
      S.text(18, 66, nb(`x = ${call}`), { 'font-size': 11, fill: C.ink, 'font-family': MONO, 'text-anchor': 'start' });
      S.text(18, 84, 'print(x)', { 'font-size': 11, fill: C.ink, 'font-family': MONO, 'text-anchor': 'start' });
      // The module: a file, far away at first.
      file = S.el('svg', { x: 214, y: 120, width: 136, height: 100, overflow: 'visible', opacity: 0.35 });
      S.el('rect', { x: 0, y: 0, width: 136, height: 96, rx: 8, fill: '#262a44', stroke: C.yellow, 'stroke-width': 1.5 }, file);
      S.text(8, 12, `${mod}.py`, { 'font-size': 9.5, fill: C.yellow, 'text-anchor': 'start' }, file);
      list = names.map((n, i) => S.text(10 + (i % 2) * 64, 32 + Math.floor(i / 2) * 16, n === '…' ? '…' : n, { 'font-size': 10.5, fill: C.ink, 'font-family': MONO, 'text-anchor': 'start' }, file));
      hit = S.el('rect', { x: 6 + (names.indexOf(pick) % 2) * 64, y: 24 + Math.floor(names.indexOf(pick) / 2) * 16, width: 56, height: 16, rx: 4, fill: 'none', stroke: C.green, 'stroke-width': 2, opacity: 0 }, file);
      link = S.el('line', { x1: 178, y1: 46, x2: 214, y2: 46, stroke: C.yellow, 'stroke-width': 2.5, opacity: 0 });
      label = S.text(96, 132, '', { 'font-size': 11, fill: C.yellow, opacity: 0 });
      res = S.text(96, 160, '', { 'font-size': 15, fill: C.green, 'font-weight': 700, opacity: 0 });
    },
    steps: [
      { say: own
        ? t('Un {m} est un fichier de code. {f} est le tien : tu y as écrit des fonctions, et il est dans le même dossier que le programme.', { m: b(t('module')), f: b(`${mod}.py`) })
        : t('Un {m} est un fichier de code déjà écrit par quelqu\'un d\'autre. {f} est livré avec Python : il contient des fonctions toutes prêtes.', { m: b(t('module')), f: b(`${mod}.py`) }), run: (S) => S.to(file, { opacity: 1 }, 500) },
      {
        say: t('{c} va chercher ce fichier et l\'accroche au programme, sous le nom {n}.', { c: b(`import ${mod}`), n: b(mod) }),
        async run(S) { await S.to(file, { y: 14 }, 800); await S.show(link); S.say(label, t('le nom « {n} » existe maintenant', { n: mod })); await S.show(label); },
      },
      {
        say: t('{c} se lit : « dans {n}, la fonction {f} ». Le point veut dire « dans ».', { c: b(esc(call)), n: mod, f: pick }),
        async run(S) { await S.show(hit); await S.wait(300); },
      },
      { say: t('La fonction fait son travail et renvoie le résultat au programme : {r}.', { r: b(result) }), async run(S) { S.say(res, `x = ${result}`); await S.show(res); } },
      {
        say: t('Tout ce que contient le module ? {d} en donne la liste. Et {h} explique une fonction.', { d: b(`dir(${mod})`), h: b(`help(${mod}.${pick})`) }),
        async run(S) { await S.hide(hit, 200); for (const el of list) { el.setAttribute('fill', C.yellow); await S.wait(70); } },
      },
    ],
  };
});

// ---------- the folders as a tree ----------

defineScene('sh-tree', () => {
  const N = { home: [180, 30, '/home/eleve'], doc: [70, 100, 'Documents'], proj: [180, 100, 'projets'], pho: [290, 100, 'photos'], jeu: [130, 168, 'jeu.py'], quiz: [230, 168, 'quiz.py'] };
  let me; let cmd; let out; let files;
  return {
    h: 240,
    setup(S) {
      for (const [a, c] of [['home', 'doc'], ['home', 'proj'], ['home', 'pho'], ['proj', 'jeu'], ['proj', 'quiz']]) S.el('line', { x1: N[a][0], y1: N[a][1] + 12, x2: N[c][0], y2: N[c][1] - 12, stroke: C.dim, 'stroke-width': 1.5 });
      files = {};
      for (const [k, [x, y, name]] of Object.entries(N)) {
        const isFile = name.endsWith('.py');
        const g = S.el('g');
        S.el('rect', { x: x - 44, y: y - 12, width: 88, height: 24, rx: isFile ? 3 : 8, fill: isFile ? '#262a44' : '#3b3f5c', stroke: isFile ? C.line : C.yellow, 'stroke-width': 1.3 }, g);
        S.text(x, y, `${isFile ? '📄 ' : '📁 '}${name}`, { 'font-size': 10.5, fill: C.ink }, g);
        files[k] = g;
      }
      me = S.el('circle', { cx: N.home[0] - 56, cy: N.home[1], r: 7, fill: C.green });
      S.el('rect', { x: 6, y: 196, width: W - 12, height: 38, rx: 8, fill: '#000' });
      cmd = S.text(14, 208, '$', { 'font-size': 11, fill: C.ink, 'font-family': MONO, 'text-anchor': 'start' });
      out = S.text(14, 224, '', { 'font-size': 11, fill: C.green, 'font-family': MONO, 'text-anchor': 'start' });
    },
    steps: [
      { say: t('Les fichiers sont rangés dans des dossiers, eux-mêmes dans des dossiers : un arbre. Le terminal est toujours {q} : le point vert.', { q: b(t('quelque part dans l\'arbre')) }), run: (S) => S.wait(300) },
      { say: t('{c} demande : « où suis-je ? »', { c: b('pwd') }), async run(S) { S.say(cmd, '$ pwd'); S.say(out, '/home/eleve'); await S.wait(300); } },
      { say: t('{c} liste ce qu\'il y a ici.', { c: b('ls') }), async run(S) { S.say(cmd, '$ ls'); S.say(out, nb('Documents/  photos/  projets/')); await S.wait(300); } },
      { say: t('{c} descend dans le dossier projets : le point vert se déplace.', { c: b('cd projets') }), async run(S) { S.say(cmd, '$ cd projets'); S.say(out, ''); await S.to(me, { cx: N.proj[0] - 56, cy: N.proj[1] }, 800); } },
      { say: t('Maintenant, {c} montre d\'autres fichiers : ceux de projets. Et {p} peut lancer jeu.py, parce qu\'on est dans son dossier.', { c: b('ls'), p: b('python3 jeu.py') }), async run(S) { S.say(cmd, '$ ls'); S.say(out, nb('jeu.py  quiz.py')); await S.wait(300); } },
      { say: t('{c} remonte d\'un étage : « .. » est le dossier qui contient celui où l\'on est.', { c: b('cd ..') }), async run(S) { S.say(cmd, '$ cd ..'); S.say(out, ''); await S.to(me, { cx: N.home[0] - 56, cy: N.home[1] }, 800); } },
    ],
  };
});
