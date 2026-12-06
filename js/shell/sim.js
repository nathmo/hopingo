// A small Linux terminal, simulated: a pretend file system, the dozen of
// commands a first Python course needs, and « python3 fichier.py » run by
// the app's own interpreter (js/py), keyboard input included.
//
//   const sh = makeShell({ files: {'/home/eleve/jeu.py': 'print(1)', '/home/eleve/photos/': null}, cwd: '/home/eleve' });
//   sh.prompt()            « eleve@ecole:~$ »
//   sh.run('ls projets')   → {out: [lines], clear?: true, waiting?: true}
//   sh.feed('12')          a line typed while a program waits at input() → {out, waiting?}
//   sh.interrupt()         Ctrl+C → {out}
//   sh.complete('cd pro')  Tab → {line, options}
//   sh.cwd, sh.history, sh.runs [{cmd, file, ok, output}], sh.exists(p), sh.isDir(p), sh.read(p), sh.list(p)
//
// A path ending with « / » in `files` is a folder. Messages are the ones
// of a French Linux; Python's own messages come from js/py (in French),
// dressed as a traceback with the name of the error.

import { runProgram } from '../py/index.js';
import { t } from '../i18n.js';

export const HOME = '/home/eleve';

// The name Python gives to an error, from the interpreter's message.
export function errorClass(error) {
  const m = error.message;
  if (error.kind === 'syntax') return /indentation|indent/i.test(m) ? 'IndentationError' : 'SyntaxError';
  if (error.kind === 'limit') return 'KeyboardInterrupt';
  if (/nom inconnu|unknown name|avant d'avoir reçu|before it was given/i.test(m)) return 'NameError';
  if (/division par zéro|division by zero/i.test(m)) return 'ZeroDivisionError';
  if (/ne sait pas lire|cannot read|hors du domaine|outside the domain/i.test(m)) return 'ValueError';
  if (/indice|index/i.test(m)) return 'IndexError';
  if (/module « .* » n'existe pas|module “.*” does not exist/i.test(m)) return 'ModuleNotFoundError';
  if (/n'a pas de (fonction|méthode)|attribut|has no (function|method|attribute)/i.test(m)) return 'AttributeError';
  return 'TypeError';
}

// The lines Python prints for an error in `file`.
export function traceback(error, file, source) {
  const cls = errorClass(error);
  const out = [];
  if (cls !== 'SyntaxError' && cls !== 'IndentationError') out.push('Traceback (most recent call last):');
  if (error.line) {
    out.push(`  File "${file}", line ${error.line}`);
    const text = String(source).split('\n')[error.line - 1];
    if (text !== undefined && text.trim()) out.push(`    ${text.trim()}`);
  }
  out.push(`${cls}: ${error.message}`);
  return out;
}

export function makeShell({ files = {}, cwd = HOME, user = 'eleve', host = 'ecole', seed = 4242 } = {}) {
  // The tree: a folder is a Map, a file is a string.
  const root = new Map();
  const split = (p) => p.split('/').filter(Boolean);
  const mk = (parts) => { let d = root; for (const x of parts) { if (!(d.get(x) instanceof Map)) d.set(x, new Map()); d = d.get(x); } return d; };
  mk(split(HOME));
  for (const [path, content] of Object.entries(files)) {
    const parts = split(path);
    if (path.endsWith('/') || content === null) mk(parts);
    else mk(parts.slice(0, -1)).set(parts[parts.length - 1], String(content));
  }
  const sh = { cwd, history: [], runs: [], user, host };
  let program = null; // a Python program waiting at input()

  // « ~/x », « ../x », « x » → an absolute path, normalised.
  const abs = (p) => {
    let s = p === '~' ? HOME : p.startsWith('~/') ? `${HOME}/${p.slice(2)}` : p.startsWith('/') ? p : `${sh.cwd}/${p}`;
    const out = [];
    for (const x of split(s)) { if (x === '.') continue; if (x === '..') out.pop(); else out.push(x); }
    s = `/${out.join('/')}`;
    return s;
  };
  const node = (p) => { let d = root; for (const x of split(abs(p))) { if (!(d instanceof Map) || !d.has(x)) return undefined; d = d.get(x); } return d; };
  const parent = (p) => { const parts = split(abs(p)); return { dir: node(`/${parts.slice(0, -1).join('/')}`), name: parts[parts.length - 1] }; };
  const base = (p) => split(abs(p)).pop() ?? '/';
  sh.exists = (p) => node(p) !== undefined;
  sh.isDir = (p) => node(p) instanceof Map;
  sh.read = (p) => { const n = node(p); return typeof n === 'string' ? n : null; };
  sh.list = (p = '.') => { const n = node(p); return n instanceof Map ? [...n.keys()].sort((a, b) => a.localeCompare(b)) : null; };
  sh.write = (p, text) => { const { dir, name } = parent(p); if (dir instanceof Map && name) dir.set(name, String(text)); };
  sh.abs = abs;
  sh.prompt = () => `${user}@${host}:${sh.cwd === HOME ? '~' : sh.cwd.startsWith(`${HOME}/`) ? `~${sh.cwd.slice(HOME.length)}` : sh.cwd}$ `;
  sh.waiting = () => !!program;

  const NOENT = t('Aucun fichier ou dossier de ce type');
  const copy = (n) => (n instanceof Map ? new Map([...n].map(([k, v]) => [k, copy(v)])) : n);
  const show = (names, d) => names.map((n) => (d.get(n) instanceof Map ? `${n}/` : n)).join('  ');

  const CMD = {
    pwd: () => [sh.cwd],
    whoami: () => [user],
    ls(args) {
      const all = args.includes('-a') || args.includes('-la') || args.includes('-al');
      const paths = args.filter((a) => !a.startsWith('-'));
      const out = [];
      for (const p of paths.length ? paths : ['.']) {
        const n = node(p);
        if (n === undefined) { out.push(`ls: ${t('impossible d\'accéder à \'{p}\'', { p })}: ${NOENT}`); continue; }
        if (!(n instanceof Map)) { out.push(p); continue; }
        const names = [...n.keys()].filter((x) => all || !x.startsWith('.')).sort((a, b) => a.localeCompare(b));
        if (paths.length > 1) out.push(`${p}:`);
        if (names.length) out.push(show(names, n));
      }
      return out;
    },
    cd(args) {
      const p = args[0] ?? '~';
      const n = node(p);
      if (n === undefined) return [`bash: cd: ${p}: ${NOENT}`];
      if (!(n instanceof Map)) return [`bash: cd: ${p}: ${t('N\'est pas un dossier')}`];
      sh.cwd = abs(p);
      return [];
    },
    mkdir(args) {
      const out = [];
      const deep = args.includes('-p');
      for (const p of args.filter((a) => !a.startsWith('-'))) {
        const { dir, name } = parent(p);
        if (node(p) !== undefined) { if (!deep) out.push(`mkdir: ${t('impossible de créer le dossier « {p} »', { p })}: ${t('Le fichier existe')}`); continue; }
        if (deep) { mk(split(abs(p))); continue; }
        if (!(dir instanceof Map)) { out.push(`mkdir: ${t('impossible de créer le dossier « {p} »', { p })}: ${NOENT}`); continue; }
        dir.set(name, new Map());
      }
      if (!args.some((a) => !a.startsWith('-'))) out.push(`mkdir: ${t('opérande manquant')}`);
      return out;
    },
    touch(args) {
      const out = [];
      for (const p of args) {
        const { dir, name } = parent(p);
        if (!(dir instanceof Map)) { out.push(`touch: ${t('impossible de créer \'{p}\'', { p })}: ${NOENT}`); continue; }
        if (!dir.has(name)) dir.set(name, '');
      }
      if (!args.length) out.push(`touch: ${t('opérande manquant')}`);
      return out;
    },
    cat(args) {
      const out = [];
      for (const p of args) {
        const n = node(p);
        if (n === undefined) out.push(`cat: ${p}: ${NOENT}`);
        else if (n instanceof Map) out.push(`cat: ${p}: ${t('est un dossier')}`);
        else if (n) out.push(...n.replace(/\n$/, '').split('\n'));
      }
      if (!args.length) out.push(`cat: ${t('opérande manquant')}`);
      return out;
    },
    cp(args) { return move('cp', args, false); },
    mv(args) { return move('mv', args, true); },
    rm(args) {
      const out = [];
      const rec = args.some((a) => /^-.*r/i.test(a));
      for (const p of args.filter((a) => !a.startsWith('-'))) {
        const { dir, name } = parent(p);
        const n = node(p);
        if (n === undefined) { out.push(`rm: ${t('impossible de supprimer \'{p}\'', { p })}: ${NOENT}`); continue; }
        if (n instanceof Map && !rec) { out.push(`rm: ${t('impossible de supprimer \'{p}\'', { p })}: ${t('est un dossier')}`); continue; }
        if (abs(p) === sh.cwd || sh.cwd.startsWith(`${abs(p)}/`)) { out.push(`rm: ${t('refus de supprimer le dossier où tu te trouves')}`); continue; }
        dir.delete(name);
      }
      if (!args.some((a) => !a.startsWith('-'))) out.push(`rm: ${t('opérande manquant')}`);
      return out;
    },
    rmdir(args) {
      const out = [];
      for (const p of args) {
        const n = node(p);
        if (n === undefined) out.push(`rmdir: ${t('impossible de supprimer \'{p}\'', { p })}: ${NOENT}`);
        else if (!(n instanceof Map)) out.push(`rmdir: ${t('impossible de supprimer \'{p}\'', { p })}: ${t('N\'est pas un dossier')}`);
        else if (n.size) out.push(`rmdir: ${t('impossible de supprimer \'{p}\'', { p })}: ${t('Le dossier n\'est pas vide')}`);
        else { const { dir, name } = parent(p); dir.delete(name); }
      }
      return out;
    },
    echo(args, raw) {
      // echo texte > fichier (or >>): the only redirection.
      const m = /^(.*?)\s*(>>?)\s*(\S+)\s*$/.exec(raw);
      const text = (m ? m[1] : raw).trim().replace(/^(["'])(.*)\1$/, '$2');
      if (!m) return [text];
      const { dir, name } = parent(m[3]);
      if (!(dir instanceof Map)) return [`bash: ${m[3]}: ${NOENT}`];
      if (dir.get(name) instanceof Map) return [`bash: ${m[3]}: ${t('est un dossier')}`];
      dir.set(name, (m[2] === '>>' ? (dir.get(name) ?? '') : '') + `${text}\n`);
      return [];
    },
    history: () => sh.history.map((c, i) => `${String(i + 1).padStart(4)}  ${c}`),
    help: () => [t('Commandes : pwd, ls, cd, mkdir, touch, cat, cp, mv, rm, echo, python3 fichier.py, clear'), t('Flèche ↑ : la commande d\'avant. Tab : compléter un nom. Ctrl+C : arrêter un programme.')],
    nano: () => [t('Ici, il n\'y a pas d\'éditeur dans le terminal : les fichiers s\'écrivent dans l\'éditeur de l\'exercice.')],
    dir: () => [t('bash: dir : sous Linux, la commande s\'appelle ls')],
    cls: () => [t('bash: cls : sous Linux, la commande s\'appelle clear')],
    type: () => [t('bash: type : sous Linux, pour afficher un fichier, la commande s\'appelle cat')],
  };
  function move(cmd, args, del) {
    const rec = args.some((a) => /^-.*r/i.test(a));
    const paths = args.filter((a) => !a.startsWith('-'));
    if (paths.length < 2) return [`${cmd}: ${t('il faut une source et une destination')}`];
    const dest = paths[paths.length - 1];
    const out = [];
    for (const src of paths.slice(0, -1)) {
      const n = node(src);
      if (n === undefined) { out.push(`${cmd}: ${t('impossible d\'évaluer \'{p}\'', { p: src })}: ${NOENT}`); continue; }
      if (n instanceof Map && !del && !rec) { out.push(`cp: ${t('-r non spécifié ; dossier \'{p}\' ignoré', { p: src })}`); continue; }
      const d = node(dest);
      let into; let name;
      if (d instanceof Map) { into = d; name = base(src); } else { const pr = parent(dest); into = pr.dir; name = pr.name; }
      if (!(into instanceof Map)) { out.push(`${cmd}: ${t('impossible de créer \'{p}\'', { p: dest })}: ${NOENT}`); continue; }
      if (del && n instanceof Map && (abs(dest) === abs(src) || abs(dest).startsWith(`${abs(src)}/`))) { out.push(`mv: ${t('impossible de déplacer un dossier dans lui-même')}`); continue; }
      into.set(name, del ? n : copy(n));
      if (del) { const pr = parent(src); if (!(pr.dir === into && pr.name === name)) pr.dir.delete(pr.name); }
    }
    return out;
  }

  // python3 fichier.py: the program runs with the lines typed so far; at
  // each new line it is run again from the start (same seed, same clock),
  // and only what is new is printed.
  function python(args) {
    const file = args.find((a) => !a.startsWith('-'));
    if (!file) return { out: [t('Ici, Python se lance avec un fichier : python3 nom_du_fichier.py')] };
    const src = sh.read(file);
    if (src === null) {
      sh.runs.push({ cmd: 'python3', file, path: abs(file), ok: false, output: [], missing: true });
      return { out: [`python3: can't open file '${abs(file)}': [Errno 2] No such file or directory`] };
    }
    // The modules: the .py files of the script's folder.
    const dirPath = abs(file).split('/').slice(0, -1).join('/') || '/';
    const mods = {};
    for (const n of sh.list(dirPath) || []) if (n.endsWith('.py') && typeof node(`${dirPath}/${n}`) === 'string') mods[n] = node(`${dirPath}/${n}`);
    program = { file, path: abs(file), src, mods, stdin: [], times: [], shown: 0, t0: Date.now(), run: { cmd: 'python3', file, path: abs(file), ok: false, output: [], stdin: [] } };
    sh.runs.push(program.run);
    return step();
  }
  function step() {
    const pg = program;
    const r = runProgram(pg.src, { stdin: pg.stdin, stdinTimes: pg.times, files: pg.mods, seed, maxSteps: 200000 });
    const lines = r.output.slice(pg.shown);
    pg.shown = r.output.length;
    pg.run.output = [...r.output];
    pg.run.stdin = [...pg.stdin];
    if (!r.ok && r.error.kind === 'input') { pg.pending = r.pending; pg.t0 = Date.now(); return { out: lines, waiting: true, pending: r.pending }; }
    program = null;
    if (r.ok) { pg.run.ok = true; return { out: lines }; }
    pg.run.error = r.error;
    if (r.error.kind === 'limit') return { out: [...lines, t('… le programme ne s\'arrête pas : dans un vrai terminal, arrête-le avec Ctrl+C.')] };
    return { out: [...lines, ...traceback(r.error, pg.path, pg.src)] };
  }
  // A line typed while a program waits at input().
  sh.feed = (text) => {
    if (!program) return { out: [] };
    program.stdin.push(String(text));
    program.times.push(Math.max(0.2, (Date.now() - program.t0) / 1000));
    // The line with the question and the answer is already on screen.
    program.shown += 1;
    return step();
  };
  sh.interrupt = () => {
    if (!program) return { out: ['^C'] };
    const pg = program;
    program = null;
    pg.run.interrupted = true;
    return { out: ['^C', 'Traceback (most recent call last):', `  File "${pg.path}"`, 'KeyboardInterrupt'] };
  };

  sh.run = (line) => {
    const raw = String(line).trim();
    if (!raw) return { out: [] };
    sh.history.push(raw);
    const [cmd, ...args] = raw.split(/\s+/);
    if (cmd === 'clear') return { out: [], clear: true };
    if (cmd === 'python3' || cmd === 'python' || cmd === 'py') {
      if (cmd === 'py') return { out: [t('bash: py : commande introuvable (py existe sous Windows ; sous Linux, écris python3)')] };
      return python(args);
    }
    if (cmd.endsWith('.py') && !cmd.includes(' ')) return { out: [t('bash: {cmd} : commande introuvable (pour lancer un programme Python : python3 {cmd})', { cmd })] };
    if (!Object.hasOwn(CMD, cmd)) return { out: [t('bash: {cmd} : commande introuvable', { cmd })] };
    return { out: CMD[cmd](args, raw.slice(cmd.length).trim()) };
  };

  // Tab: completes the last word with a command or a file name.
  sh.complete = (line) => {
    const m = /^(.*?)(\S*)$/.exec(line);
    const [, head, word] = m;
    let options;
    if (!head.trim()) options = [...Object.keys(CMD), 'python3', 'clear'].filter((c) => c.startsWith(word) && !['dir', 'cls', 'type', 'nano'].includes(c)).map((c) => `${c} `);
    else {
      const cut = word.lastIndexOf('/');
      const dirPart = cut >= 0 ? word.slice(0, cut + 1) : '';
      const stem = word.slice(cut + 1);
      const d = node(dirPart || '.');
      options = d instanceof Map ? [...d.keys()].filter((n) => n.startsWith(stem) && (stem.startsWith('.') || !n.startsWith('.'))).sort().map((n) => dirPart + n + (d.get(n) instanceof Map ? '/' : ' ')) : [];
    }
    if (!options.length) return { line, options: [] };
    if (options.length === 1) return { line: head + options[0], options: [] };
    // The longest common start.
    let common = options[0];
    for (const o of options) while (!o.startsWith(common)) common = common.slice(0, -1);
    return { line: head + (common.length > word.length ? common : word), options: options.map((o) => o.trim()) };
  };
  return sh;
}

// Does a shell meet a goal? goal: {cwd?, exists?: [paths], dirs?: [paths],
// missing?: [paths], ran?: file name run with success, output?: text the
// run printed, used?: [commands typed], content?: {path: text included}}.
// → [{ok, text}] one line per condition.
export function checkGoal(sh, goal) {
  const out = [];
  const add = (ok, text) => out.push({ ok: !!ok, text });
  if (goal.cwd) add(sh.cwd === sh.abs(goal.cwd), t('être dans le dossier {p}', { p: goal.cwd }));
  for (const p of goal.exists || []) add(sh.exists(p) && !sh.isDir(p), t('le fichier {p} existe', { p }));
  for (const p of goal.dirs || []) add(sh.isDir(p), t('le dossier {p} existe', { p }));
  for (const p of goal.missing || []) add(!sh.exists(p), t('{p} n\'existe plus', { p }));
  for (const [p, text] of Object.entries(goal.content || {})) add((sh.read(p) || '').includes(text), t('{p} contient « {text} »', { p, text }));
  if (goal.ran) {
    const run = sh.runs.filter((r) => r.path === sh.abs(goal.ran) || r.file === goal.ran).pop();
    add(run && run.ok && (!goal.output || run.output.join('\n').includes(goal.output)), goal.output ? t('lancer {f} jusqu\'au bout (il affiche « {o} »)', { f: goal.ran.split('/').pop(), o: goal.output }) : t('lancer {f} avec Python, jusqu\'au bout', { f: goal.ran.split('/').pop() }));
  }
  for (const c of goal.used || []) add(sh.history.some((h) => h.split(/\s+/)[0] === c), t('utiliser la commande {c}', { c }));
  return out;
}
