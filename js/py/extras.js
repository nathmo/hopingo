// What a first Python course needs beyond the numerical subset: methods of
// texts, f-string formats, the modules random and time, input(), dir() and
// help(). Values as in builtins.js; messages in French.
//
// random is seeded (ctx.seed) and time is a virtual clock (ctx.clock, in
// seconds; sleep and input move it forward), so that a program run twice
// with the same keyboard input does exactly the same thing: the terminal
// of the app re-runs a program from the start at each line typed.

import { PyError } from './lexer.js';
import { t as tr } from '../i18n.js';
import { repr, str, isInt, isNum, isFloat, big, toF, typeName, anType, iterate, toIndex, floatRepr, tuple, isTuple, MAX_LIST } from './builtins.js';

const err = (m) => new PyError(m);
const B = (name, fn, kw = false) => ({ k: 'builtin', name, fn, kw });
const need = (name, args, lo, hi = lo) => {
  if (args.length < lo || args.length > hi) throw err(tr('{name}() : nombre d\'arguments incorrect ({n} donné(s))', { name, n: args.length }));
};
const text = (name, v) => {
  if (typeof v !== 'string') throw err(tr('{name}() demande un texte, pas un {type}', { name, type: typeName(v), an: anType(v) }));
  return v;
};

// ---------- methods of texts ----------

export const STR_METHODS = ['capitalize', 'count', 'endswith', 'find', 'index', 'isalpha', 'isdigit', 'islower', 'isupper', 'join', 'lower', 'replace', 'split', 'startswith', 'strip', 'title', 'upper'];

export function strMethod(self, name) {
  const M = {
    upper: (a) => { need('upper', a, 0); return self.toUpperCase(); },
    lower: (a) => { need('lower', a, 0); return self.toLowerCase(); },
    capitalize: (a) => { need('capitalize', a, 0); return self.charAt(0).toUpperCase() + self.slice(1).toLowerCase(); },
    title: (a) => { need('title', a, 0); return self.toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (m, x, y) => x + y.toUpperCase()); },
    strip: (a) => { need('strip', a, 0); return self.trim(); },
    count: (a) => { need('count', a, 1); const x = text('count', a[0]); return BigInt(x ? self.split(x).length - 1 : self.length + 1); },
    find: (a) => { need('find', a, 1); return BigInt(self.indexOf(text('find', a[0]))); },
    index: (a) => {
      need('index', a, 1);
      const k = self.indexOf(text('index', a[0]));
      if (k < 0) throw err(tr('{v} n\'est pas dans le texte', { v: repr(a[0]) }));
      return BigInt(k);
    },
    replace: (a) => { need('replace', a, 2); return self.split(text('replace', a[0])).join(text('replace', a[1])); },
    startswith: (a) => { need('startswith', a, 1); return self.startsWith(text('startswith', a[0])); },
    endswith: (a) => { need('endswith', a, 1); return self.endsWith(text('endswith', a[0])); },
    isdigit: (a) => { need('isdigit', a, 0); return /^\d+$/.test(self); },
    isalpha: (a) => { need('isalpha', a, 0); return /^\p{L}+$/u.test(self); },
    isupper: (a) => { need('isupper', a, 0); return self !== self.toLowerCase() && self === self.toUpperCase(); },
    islower: (a) => { need('islower', a, 0); return self !== self.toUpperCase() && self === self.toLowerCase(); },
    split: (a) => {
      need('split', a, 0, 1);
      if (!a.length) return self.trim() ? self.trim().split(/\s+/) : [];
      const sep = text('split', a[0]);
      if (!sep) throw err(tr('split() : le séparateur ne peut pas être vide'));
      return self.split(sep);
    },
    join: (a) => {
      need('join', a, 1);
      const items = iterate(a[0]);
      for (const x of items) if (typeof x !== 'string') throw err(tr('join() ne colle que des textes : convertis avec str(…)'));
      return items.join(self);
    },
  };
  if (!M[name]) {
    if (name === 'append') throw err(tr('un texte n\'a pas de méthode « append » : pour ajouter, écris texte = texte + "…"'));
    throw err(tr('un texte n\'a pas de méthode « {name} »', { name }));
  }
  return B(name, M[name]);
}

// ---------- f"{x:.2f}" ----------

export function formatValue(v, spec) {
  if (!spec) return str(v);
  const m = /^([<>^]?)(0?)(\d*)(?:\.(\d+))?([fd%s]?)$/.exec(spec);
  if (!m) throw err(tr('format « {spec} » inconnu (essaie .2f)', { spec }));
  const [, align, zero, width, prec, kind] = m;
  let out;
  if (kind === 'f' || (prec !== undefined && kind === '')) {
    if (!isNum(v)) throw err(tr('le format « {spec} » demande un nombre', { spec }));
    out = toF(v).toFixed(Number(prec ?? 6));
  } else if (kind === '%') {
    if (!isNum(v)) throw err(tr('le format « {spec} » demande un nombre', { spec }));
    out = `${(toF(v) * 100).toFixed(Number(prec ?? 6))}%`;
  } else if (kind === 'd') {
    if (!isInt(v)) throw err(tr('le format « d » demande un entier'));
    out = String(big(v));
  } else out = str(v);
  const w = Number(width || 0);
  if (out.length < w) {
    const pad = (zero ? '0' : ' ').repeat(w - out.length);
    const left = align === '<' || (!align && typeof v === 'string');
    out = align === '^' ? pad.slice(0, pad.length >> 1) + out + pad.slice(pad.length >> 1) : left ? out + pad : pad + out;
  }
  return out;
}

// ---------- random ----------

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomModule(ctx) {
  let rnd = mulberry(ctx.seed);
  // (random belongs to the main program: ctx is its interpreter.)
  const int = (name, v) => { if (!isInt(v)) throw err(tr('{name}() demande des entiers', { name })); return Number(big(v)); };
  const attrs = {
    seed: B('seed', (a) => { need('random.seed', a, 0, 1); rnd = mulberry(a.length && isNum(a[0]) ? Math.floor(toF(a[0])) : ctx.seed); return null; }),
    random: B('random', (a) => { need('random.random', a, 0); return rnd(); }),
    randint: B('randint', (a) => {
      need('random.randint', a, 2);
      const lo = int('random.randint', a[0]); const hi = int('random.randint', a[1]);
      if (hi < lo) throw err(tr('random.randint({a}, {b}) : le premier nombre doit être le plus petit', { a: lo, b: hi }));
      return BigInt(lo + Math.floor(rnd() * (hi - lo + 1)));
    }),
    uniform: B('uniform', (a) => { need('random.uniform', a, 2); const lo = toF(a[0]); return lo + rnd() * (toF(a[1]) - lo); }),
    choice: B('choice', (a) => {
      need('random.choice', a, 1);
      const items = typeof a[0] === 'string' ? [...a[0]] : iterate(a[0]);
      if (!items.length) throw err(tr('random.choice() d\'une liste vide'));
      return items[Math.floor(rnd() * items.length)];
    }),
    shuffle: B('shuffle', (a) => {
      need('random.shuffle', a, 1);
      const L = a[0];
      if (!Array.isArray(L) || isTuple(L)) throw err(tr('random.shuffle() demande une liste'));
      for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
      return null;
    }),
  };
  return { k: 'module', name: 'random', attrs };
}

// ---------- time ----------

export function timeModule(ctx) {
  const attrs = {
    time: B('time', (a) => { need('time.time', a, 0); ctx.root.clock += 0.0001; return ctx.root.clock; }),
    sleep: B('sleep', (a) => {
      need('time.sleep', a, 1);
      if (!isNum(a[0]) || toF(a[0]) < 0) throw err(tr('time.sleep() demande un nombre de secondes positif'));
      ctx.root.clock += toF(a[0]);
      return null;
    }),
  };
  return { k: 'module', name: 'time', attrs };
}

// ---------- help() ----------

// One line per function: what help() prints. (French, translated by tr.)
const DOCS = {
  print: 'print(valeur, ..., sep=" ", end="\\n") : affiche les valeurs dans le terminal.',
  input: 'input(question) : attend une ligne tapée au clavier et la renvoie, toujours comme un texte.',
  len: 'len(x) : le nombre d\'éléments d\'une liste ou de caractères d\'un texte.',
  int: 'int(x) : convertit en nombre entier (int("12") vaut 12).',
  float: 'float(x) : convertit en nombre à virgule (float("2.5") vaut 2.5).',
  str: 'str(x) : convertit en texte (str(12) vaut "12").',
  range: 'range(n) : les entiers de 0 à n − 1. range(a, b) : de a à b − 1.',
  abs: 'abs(x) : la valeur absolue.', round: 'round(x, n) : arrondit x à n décimales.',
  min: 'min(…) : la plus petite valeur.', max: 'max(…) : la plus grande valeur.', sum: 'sum(liste) : la somme des éléments.',
  sorted: 'sorted(liste) : une nouvelle liste, triée.', type: 'type(x) : le type de x (int, float, str, bool, list…).',
  dir: 'dir(module) : la liste de tous les noms que contient le module.', help: 'help(x) : affiche l\'aide de x.',
  ord: 'ord(c) : le numéro du caractère c.', chr: 'chr(n) : le caractère de numéro n.', bin: 'bin(n) : l\'écriture de n en binaire.',
  'math.sqrt': 'math.sqrt(x) : la racine carrée de x.', 'math.pi': 'math.pi : le nombre π = 3.14159…',
  'math.floor': 'math.floor(x) : arrondit vers le bas.', 'math.ceil': 'math.ceil(x) : arrondit vers le haut.',
  'math.pow': 'math.pow(x, y) : x puissance y.', 'math.sin': 'math.sin(x) : le sinus de x (x en radians).', 'math.cos': 'math.cos(x) : le cosinus de x (x en radians).',
  'math.factorial': 'math.factorial(n) : 1 × 2 × … × n.', 'math.gcd': 'math.gcd(a, b) : le plus grand diviseur commun.',
  'random.randint': 'random.randint(a, b) : un entier au hasard entre a et b, a et b compris.',
  'random.random': 'random.random() : un nombre à virgule au hasard entre 0 et 1.',
  'random.choice': 'random.choice(liste) : un élément de la liste, au hasard.',
  'random.shuffle': 'random.shuffle(liste) : mélange la liste.',
  'random.seed': 'random.seed(n) : fixe le hasard (pour retrouver les mêmes tirages).',
  'random.uniform': 'random.uniform(a, b) : un nombre à virgule au hasard entre a et b.',
  'time.time': 'time.time() : l\'heure qu\'il est, en secondes. Deux appels donnent une durée par soustraction.',
  'time.sleep': 'time.sleep(s) : attend s secondes.',
};
const MODULE_DOC = {
  math: 'Module math : les fonctions mathématiques.',
  random: 'Module random : le hasard (dés, tirages, mélanges).',
  time: 'Module time : l\'heure et les pauses.',
};

export function helpLines(v, label = null) {
  if (v && v.k === 'module') {
    const names = Object.keys(v.attrs).sort();
    const head = MODULE_DOC[v.name] ? tr(MODULE_DOC[v.name]) : tr('Module {name} : un fichier {name}.py écrit par toi.', { name: v.name });
    const lines = names.map((n) => (DOCS[`${v.name}.${n}`] ? `  ${tr(DOCS[`${v.name}.${n}`])}` : `  ${v.name}.${n}`));
    return [head, ...lines];
  }
  if (v && v.k === 'builtin') {
    const key = label && DOCS[label] ? label : DOCS[v.name] ? v.name : Object.keys(DOCS).find((k) => k.endsWith(`.${v.name}`));
    return [key ? tr(DOCS[key]) : tr('{name}(…) : une fonction de Python.', { name: v.name })];
  }
  if (v && v.k === 'func') return [tr('{name}({params}) : une fonction écrite dans ce programme.', { name: v.name, params: v.params.map((p) => p.name).join(', ') })];
  return [tr('{v} : une valeur de type {type}.', { v: repr(v), type: typeName(v) })];
}

// ---------- the builtins of the course ----------

export function courseBuiltins(ctx) {
  return {
    input: B('input', (a) => {
      need('input', a, 0, 1);
      // The keyboard, the screen and the clock are those of the main program.
      const r = ctx.root;
      if (a.length && !r.quiet) ctx.write(str(a[0]));
      if (r.stdinAt >= r.stdin.length) throw new PyError(tr('le programme attend une saisie au clavier'), null, 'input');
      const k = r.stdinAt++;
      // The time the person took to answer (2,5 s when not measured).
      r.clock += r.stdinTimes[k] ?? 2.5;
      const line = String(r.stdin[k]);
      if (!r.quiet) ctx.write(`${line}\n`);
      return line;
    }),
    ord: B('ord', (a) => { need('ord', a, 1); const c = text('ord', a[0]); if ([...c].length !== 1) throw err(tr('ord() demande un seul caractère')); return BigInt(c.codePointAt(0)); }),
    chr: B('chr', (a) => { need('chr', a, 1); return String.fromCodePoint(toIndex(a[0], 'argument de chr')); }),
    bin: B('bin', (a) => { need('bin', a, 1); if (!isInt(a[0])) throw err(tr('bin() demande un entier')); const n = big(a[0]); return `${n < 0n ? '-' : ''}0b${(n < 0n ? -n : n).toString(2)}`; }),
    type: B('type', (a) => {
      need('type', a, 1);
      const v = a[0];
      const n = v === null ? 'NoneType' : typeof v === 'boolean' ? 'bool' : typeof v === 'bigint' ? 'int' : typeof v === 'number' ? 'float' : typeof v === 'string' ? 'str' : isTuple(v) ? 'tuple' : Array.isArray(v) ? 'list' : v.k === 'module' ? 'module' : v.k === 'range' ? 'range' : 'function';
      return `<class '${n}'>`;
    }),
    reversed: B('reversed', (a) => { need('reversed', a, 1); return (typeof a[0] === 'string' ? [...a[0]] : iterate(a[0])).reverse(); }),
    dir: B('dir', (a) => {
      need('dir', a, 0, 1);
      if (!a.length) return [...ctx.globals.keys()].sort();
      const v = a[0];
      if (v && v.k === 'module') return Object.keys(v.attrs).sort();
      if (typeof v === 'string') return [...STR_METHODS];
      if (Array.isArray(v)) return ['append', 'copy', 'count', 'extend', 'index', 'insert', 'pop', 'reverse'];
      return [];
    }),
    help: B('help', (a) => {
      need('help', a, 1);
      for (const line of helpLines(a[0], ctx.helpLabel)) ctx.write(`${line}\n`);
      return null;
    }),
  };
}

export { floatRepr, tuple, MAX_LIST, isFloat };
