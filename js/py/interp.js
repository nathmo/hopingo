// A tree-walking interpreter of the Python subset (spec §12, step U9). No
// eval, no Function: the AST of js/py/parser.js is walked by hand.
//   new Interp({maxSteps, maxDepth}).run(src, {lineOffset}) executes a
//   module in the interpreter's globals; .evalSource(expr) evaluates one
//   expression there. Errors are PyError (message in French, line).
// Limits: maxSteps elementary operations (statements, operators, calls,
// subscripts; default 200 000), call depth 100, lists of 10 000 elements.
// Functions see the globals and their own locals (a name assigned in a
// function is local to it, as in Python); no closure modifies an outer
// variable.

import { PyError } from './lexer.js';
import { parseProgram, parseExpr } from './parser.js';
import {
  binop, unop, compare, truthy, getIndex, setIndex, getSlice, iterate, rangeLen, tuple, isTuple,
  makeBuiltins, mathModule, listMethod, typeName, anType, argsMessage, repr, MAX_LIST,
} from './builtins.js';
import { strMethod, formatValue, randomModule, timeModule, courseBuiltins } from './extras.js';
import { t as tr } from '../i18n.js';

export const LIMIT_MESSAGE = tr('Le programme ne s\'arrête pas (boucle infinie ?)');
const RECURSION = tr('trop d\'appels imbriqués (récursion sans fin ?)');

// Signals of control flow, returned by exec().
const BREAK = { sig: 'break' };
const CONTINUE = { sig: 'continue' };

// The names a function assigns (its locals).
function localNames(body, out = new Set()) {
  const target = (t) => {
    if (t.k === 'name') out.add(t.id);
    else if (t.k === 'tuple' || t.k === 'list') t.items.forEach(target);
  };
  for (const s of body) {
    switch (s.k) {
      case 'assign': s.targets.forEach(target); break;
      case 'aug': target(s.target); break;
      case 'for': target(s.target); localNames(s.body, out); break;
      case 'while': localNames(s.body, out); break;
      case 'if': s.branches.forEach(([, b]) => localNames(b, out)); if (s.orelse) localNames(s.orelse, out); break;
      case 'def': out.add(s.name); break;
      case 'import': out.add(s.alias || s.name); break;
      default: break;
    }
  }
  return out;
}

export class Interp {
  // stdin: the lines typed at the keyboard, in order (input() takes the
  // next one; none left → a PyError of kind 'input'). stdinTimes: the
  // seconds each took. files: {'outils.py': source}, the student's own
  // modules. seed: the seed of random. trace: record every step (the film).
  constructor({ maxSteps = 200000, maxDepth = 100, stdin = [], stdinTimes = [], files = {}, seed = 12345, now = 1700000000, trace = false, quiet = false, share = null } = {}) {
    this.maxSteps = maxSteps;
    this.maxDepth = maxDepth;
    this.steps = 0;
    this.depth = 0;
    this.output = [];
    this.partial = '';
    this.stdin = stdin;
    this.stdinTimes = stdinTimes;
    this.stdinAt = 0;
    this.files = files;
    this.seed = seed;
    this.clock = now;
    this.importing = [];
    this.quiet = quiet; // input() shows neither its question nor the answer (the judge reads only what print writes)
    this.traceLog = trace ? [] : null;
    this.globals = new Map();
    this.builtins = { ...makeBuiltins(this), ...courseBuiltins(this) };
    this.modules = { math: mathModule(), random: randomModule(this), time: timeModule(this) };
    // A module being imported runs in its own interpreter, on the same
    // screen, keyboard, clock and step count.
    this.root = share || this;
  }

  // Text to the screen: complete lines go to output, the rest waits.
  write(text) {
    const r = this.root;
    const parts = (r.partial + text).split('\n');
    r.partial = parts.pop();
    r.output.push(...parts);
  }

  // The line still open (a prompt without its answer) becomes a line.
  flush() {
    if (this.partial) { this.output.push(this.partial); this.partial = ''; }
  }

  // The variables on show: globals and the current function's, as text.
  snapshot(scope) {
    const out = [];
    const add = (name, v) => {
      if (name.startsWith('__')) return;
      const kind = v && v.k === 'module' ? 'module' : v && (v.k === 'func' || v.k === 'builtin') ? 'func' : 'value';
      const r = kind === 'module' ? 'module' : kind === 'func' ? 'def' : repr(v);
      out.push({ name, value: r.length > 22 ? `${r.slice(0, 20)}…` : r, kind, local: false });
    };
    for (const [k, v] of this.globals) add(k, v);
    if (scope) for (const [k, v] of scope.vars) { add(k, v); out[out.length - 1].local = true; }
    return out;
  }

  record(line, scope) {
    const log = this.root.traceLog;
    if (!log || log.length >= 400 || this !== this.root) return;
    log.push({ line, vars: this.snapshot(scope), out: [...this.output, ...(this.partial ? [this.partial] : [])] });
  }

  tick(n = 1) {
    const r = this.root;
    r.steps += n;
    if (r.steps > r.maxSteps) throw new PyError(LIMIT_MESSAGE, this.line ?? null, 'limit');
  }

  // Runs a program (a module) in the globals.
  run(src, { lineOffset = 0 } = {}) {
    const body = parseProgram(src, { lineOffset });
    this.execBlock(body, null);
    return this;
  }

  // import name: math, random, time, or a file name.py of the student.
  module(name) {
    const r = this.root;
    if (r.modules[name]) return r.modules[name];
    const src = r.files[`${name}.py`];
    if (src === undefined) {
      throw new PyError(name === 'numpy'
        ? tr('numpy n\'est pas disponible : les matrices sont des listes de listes, et les fonctions utiles (zeros, matvec…) sont données')
        : tr('le module « {name} » n\'existe pas ici (modules : math, random, time, ou un fichier {name}.py à côté du programme)', { name }));
    }
    if (r.importing.includes(name)) throw new PyError(tr('le module « {name} » s\'importe lui-même', { name }));
    r.importing.push(name);
    const child = new Interp({ share: r });
    child.modules = r.modules;
    try { child.run(src); } catch (e) {
      if (e instanceof PyError && !e.inModule) { e.message = tr('dans {file} : {message}', { file: `${name}.py`, message: e.line ? tr('ligne {line} : {message}', { line: e.line, message: e.message }) : e.message }); e.inModule = true; e.line = null; }
      throw e;
    } finally { r.importing.pop(); }
    const m = { k: 'module', name, attrs: Object.fromEntries(child.globals) };
    r.modules[name] = m;
    return m;
  }

  evalSource(src) {
    const e = parseExpr(src);
    return this.eval(e, null);
  }

  get(name) { return this.globals.get(name); }
  set(name, v) { this.globals.set(name, v); }

  // ---------- statements ----------

  execBlock(body, scope) {
    for (const s of body) {
      const r = this.exec(s, scope);
      if (r) return r;
    }
    return null;
  }

  exec(s, scope) {
    this.line = s.line;
    this.tick();
    if (this.root.traceLog) {
      // The film: the state after each simple statement, and at each test
      // of an if, a while or a for.
      if (s.k === 'if' || s.k === 'while' || s.k === 'for' || s.k === 'return') { if (s.k === 'if' || s.k === 'return') this.record(s.line, scope); }
      else {
        const r = this.exec1(s, scope);
        this.record(s.line, scope);
        return r;
      }
    }
    return this.exec1(s, scope);
  }

  exec1(s, scope) {
    try {
      switch (s.k) {
        case 'expr': this.eval(s.e, scope); return null;
        case 'assign': {
          const v = this.eval(s.value, scope);
          for (const t of s.targets) this.assign(t, v, scope);
          return null;
        }
        case 'aug': {
          const cur = this.eval(s.target, scope);
          const v = this.eval(s.value, scope);
          this.line = s.line;
          let res;
          // a += [x] extends the list in place, as Python does.
          if (s.op === '+' && Array.isArray(cur) && !isTuple(cur) && Array.isArray(v)) {
            if (cur.length + v.length > MAX_LIST) throw new PyError(tr('liste trop longue'));
            cur.push(...v);
            res = cur;
          } else res = binop(s.op, cur, v);
          this.assign(s.target, res, scope);
          return null;
        }
        case 'if': {
          for (const [cond, body] of s.branches) {
            if (truthy(this.eval(cond, scope))) return this.execBlock(body, scope);
          }
          return s.orelse ? this.execBlock(s.orelse, scope) : null;
        }
        case 'while': {
          while (truthy(this.eval(s.cond, scope))) {
            this.line = s.line;
            this.tick();
            this.record(s.line, scope);
            const r = this.execBlock(s.body, scope);
            if (r === BREAK) break;
            if (r && r !== CONTINUE) return r;
          }
          return null;
        }
        case 'for': {
          const it = this.eval(s.iter, scope);
          if (it && it.k === 'range') {
            const n = rangeLen(it);
            let x = it.start;
            for (let i = 0; i < n; i++, x += it.step) {
              this.line = s.line;
              this.tick();
              this.assign(s.target, x, scope);
              this.record(s.line, scope);
              const r = this.execBlock(s.body, scope);
              if (r === BREAK) break;
              if (r && r !== CONTINUE) return r;
            }
            return null;
          }
          if (Array.isArray(it)) {
            // Python walks the live list.
            for (let i = 0; i < it.length; i++) {
              this.line = s.line;
              this.tick();
              this.assign(s.target, it[i], scope);
              this.record(s.line, scope);
              const r = this.execBlock(s.body, scope);
              if (r === BREAK) break;
              if (r && r !== CONTINUE) return r;
            }
            return null;
          }
          for (const x of iterate(it)) {
            this.tick();
            this.assign(s.target, x, scope);
              this.record(s.line, scope);
            const r = this.execBlock(s.body, scope);
            if (r === BREAK) break;
            if (r && r !== CONTINUE) return r;
          }
          return null;
        }
        case 'def': {
          const fn = { k: 'func', name: s.name, params: s.params.map((p) => ({ name: p.name, dflt: p.dflt ? this.eval(p.dflt, scope) : undefined })), body: s.body, locals: localNames(s.body, new Set(s.params.map((p) => p.name))), line: s.line };
          this.store(s.name, fn, scope);
          return null;
        }
        case 'return': return { sig: 'return', value: s.e ? this.eval(s.e, scope) : null };
        case 'break': return BREAK;
        case 'continue': return CONTINUE;
        case 'pass': return null;
        case 'import': {
          this.store(s.alias || s.name, this.module(s.name), scope);
          return null;
        }
        case 'from': {
          const m = this.module(s.module);
          const names = s.names[0] === '*' ? Object.keys(m.attrs) : s.names;
          for (const n of names) {
            if (!(n in m.attrs)) throw new PyError(tr('{module} n\'a pas de fonction « {name} »', { module: s.module, name: n }));
            this.store(n, m.attrs[n], scope);
          }
          return null;
        }
        default: throw new PyError(`instruction inconnue ${s.k}`);
      }
    } catch (e) {
      throw this.located(e, s.line);
    }
  }

  located(e, line) {
    if (e instanceof PyError) {
      if (!e.line) e.line = line;
      return e;
    }
    if (e instanceof RangeError) return new PyError(RECURSION, line, 'limit');
    return e;
  }

  store(name, v, scope) {
    if (scope) scope.vars.set(name, v);
    else this.globals.set(name, v);
  }

  assign(t, v, scope) {
    switch (t.k) {
      case 'name': this.store(t.id, v, scope); return;
      case 'index': {
        const seq = this.eval(t.e, scope);
        const i = this.eval(t.i, scope);
        this.tick();
        setIndex(seq, i, v);
        return;
      }
      case 'tuple': case 'list': {
        const items = Array.isArray(v) ? v : (v && v.k === 'range') || typeof v === 'string' ? iterate(v) : null;
        if (!items) throw new PyError(tr('on ne peut pas répartir un {type} dans {n} variables', { type: typeName(v), an: anType(v), n: t.items.length }));
        if (items.length !== t.items.length) throw new PyError(tr('{n} variables à gauche, mais {m} valeurs à droite', { n: t.items.length, m: items.length }));
        const vals = items.slice();
        t.items.forEach((x, k) => this.assign(x, vals[k], scope));
        return;
      }
      case 'attr': throw new PyError(tr('on ne peut pas modifier un attribut ici'));
      default: throw new PyError(tr('affectation impossible'));
    }
  }

  // ---------- expressions ----------

  lookup(name, scope) {
    if (scope) {
      if (scope.vars.has(name)) return scope.vars.get(name);
      if (scope.fn.locals.has(name)) throw new PyError(tr('la variable {name} est utilisée avant d\'avoir reçu une valeur', { name }));
    }
    if (this.globals.has(name)) return this.globals.get(name);
    if (name in this.builtins) return this.builtins[name];
    if (name === 'math') throw new PyError(tr('nom inconnu : math (as-tu écrit « import math » ?)'));
    if (name === 'random' || name === 'time') throw new PyError(tr('nom inconnu : {name} (as-tu écrit « import {name} » ?)', { name }));
    if (name === 'randint' || name === 'choice') throw new PyError(tr('nom inconnu : {name} (écris random.{name}, après « import random »)', { name }));
    if (['sqrt', 'exp', 'log', 'sin', 'cos', 'tan', 'pi'].includes(name)) throw new PyError(tr('nom inconnu : {name} (écris math.{name})', { name }));
    if (name === 'true' || name === 'false') throw new PyError(tr('nom inconnu : {name} (en Python : {py})', { name, py: name === 'true' ? 'True' : 'False' }));
    throw new PyError(tr('nom inconnu : {name}', { name }));
  }

  eval(e, scope) {
    switch (e.k) {
      case 'num': return 'int' in e.v ? e.v.int : e.v.float;
      case 'str': return e.v;
      case 'const': return e.v;
      case 'fstr': {
        let out = '';
        for (const part of e.parts) {
          if (typeof part === 'string') { out += part; continue; }
          const v = this.eval(part.e, scope);
          try { out += formatValue(v, part.spec); } catch (err) { throw this.located(err, e.line); }
        }
        return out;
      }
      case 'name': return this.lookup(e.id, scope);
      case 'list': {
        this.tick();
        return e.items.map((x) => this.eval(x, scope));
      }
      case 'tuple': return tuple(e.items.map((x) => this.eval(x, scope)));
      case 'bin': {
        const l = this.eval(e.l, scope);
        const r = this.eval(e.r, scope);
        this.tick();
        try { return binop(e.op, l, r); } catch (err) { throw this.located(err, e.line); }
      }
      case 'unary': {
        const v = this.eval(e.e, scope);
        this.tick();
        try { return unop(e.op, v); } catch (err) { throw this.located(err, e.line); }
      }
      case 'not': return !truthy(this.eval(e.e, scope));
      case 'bool': {
        const l = this.eval(e.l, scope);
        this.tick();
        if (e.op === 'and') return truthy(l) ? this.eval(e.r, scope) : l;
        return truthy(l) ? l : this.eval(e.r, scope);
      }
      case 'cmp': {
        let left = this.eval(e.items[0], scope);
        for (let i = 0; i < e.ops.length; i++) {
          const right = this.eval(e.items[i + 1], scope);
          this.tick();
          let ok;
          try { ok = compare(e.ops[i], left, right); } catch (err) { throw this.located(err, e.line); }
          if (!ok) return false;
          left = right;
        }
        return true;
      }
      case 'ifexp': return truthy(this.eval(e.cond, scope)) ? this.eval(e.a, scope) : this.eval(e.b, scope);
      case 'index': {
        const seq = this.eval(e.e, scope);
        const i = this.eval(e.i, scope);
        this.tick();
        try { return getIndex(seq, i); } catch (err) { throw this.located(err, e.line); }
      }
      case 'slice': {
        const seq = this.eval(e.e, scope);
        const lo = e.lo ? this.eval(e.lo, scope) : null;
        const hi = e.hi ? this.eval(e.hi, scope) : null;
        const st = e.step ? this.eval(e.step, scope) : null;
        this.tick();
        try { return getSlice(seq, lo, hi, st); } catch (err) { throw this.located(err, e.line); }
      }
      case 'attr': {
        const obj = this.eval(e.e, scope);
        if (obj && obj.k === 'module') {
          if (!(e.name in obj.attrs)) throw new PyError(tr('{module} n\'a pas de fonction « {name} »', { module: obj.name, name: e.name }), e.line);
          return obj.attrs[e.name];
        }
        if (Array.isArray(obj)) {
          try { return { ...listMethod(obj, e.name), k: 'builtin' }; } catch (err) { throw this.located(err, e.line); }
        }
        if (typeof obj === 'string') {
          try { return strMethod(obj, e.name); } catch (err) { throw this.located(err, e.line); }
        }
        if (obj === null) throw new PyError(tr('None n\'a pas d\'attribut « {name} » : une fonction a-t-elle oublié son return ?', { name: e.name }), e.line);
        throw new PyError(tr('un {type} n\'a pas d\'attribut « {name} »', { type: typeName(obj), an: anType(obj), name: e.name }), e.line);
      }
      case 'call': {
        const f = this.eval(e.f, scope);
        const args = e.args.map((a) => this.eval(a, scope));
        let kwargs = null;
        if (e.kwargs?.length) {
          kwargs = {};
          for (const [k, x] of e.kwargs) kwargs[k] = this.eval(x, scope);
        }
        this.tick();
        // help(math.sqrt): the name as written, for the help text.
        if (f && f.name === 'help' && f.k === 'builtin') this.helpLabel = e.args[0]?.k === 'attr' && e.args[0].e.k === 'name' ? `${e.args[0].e.id}.${e.args[0].name}` : e.args[0]?.k === 'name' ? e.args[0].id : null;
        return this.call(f, args, e.line, e.f, kwargs);
      }
      default: throw new PyError(`expression inconnue ${e.k}`, e.line);
    }
  }

  call(f, args, line, fnode, kwargs = null) {
    if (!f || (f.k !== 'func' && f.k !== 'builtin')) {
      const name = fnode?.k === 'name' ? fnode.id : null;
      const vars = { name, type: typeName(f), an: anType(f) };
      const msg = name ? tr('{name} est un {type}, pas une fonction : on ne peut pas l\'appeler avec (…)', vars) : tr('un {type} n\'est pas une fonction : on ne peut pas l\'appeler avec (…)', vars);
      throw new PyError(Array.isArray(f) ? `${msg} (${tr('pour une case, écris [i]')})` : msg, line);
    }
    if (f.k === 'builtin') {
      const prev = this.line;
      if (kwargs && !f.kw) throw new PyError(tr('{name}() n\'accepte pas d\'argument nommé (« {k}=… »)', { name: f.name, k: Object.keys(kwargs)[0] }), line);
      try { return f.fn(args, this, kwargs || {}); } catch (err) { throw this.located(err, line); } finally { this.line = prev; }
    }
    // A user function.
    const ps = f.params;
    // Keyword arguments take the place of their parameter.
    if (kwargs) {
      args = args.slice();
      for (const [k, v] of Object.entries(kwargs)) {
        const i = ps.findIndex((p) => p.name === k);
        if (i < 0) throw new PyError(tr('{name}() n\'a pas de paramètre « {k} »', { name: f.name, k }), line);
        if (i < args.length && args[i] !== undefined) throw new PyError(tr('{name}() : le paramètre « {k} » reçoit deux valeurs', { name: f.name, k }), line);
        while (args.length < i) args.push(undefined);
        args[i] = v;
      }
      args = args.map((a, i) => (a === undefined ? ps[i].dflt : a));
      if (args.some((a) => a === undefined)) throw new PyError(tr('{name}() : il manque un argument', { name: f.name }), line);
    }
    if (args.length > ps.length || args.length < ps.filter((p) => p.dflt === undefined).length) {
      const need = ps.filter((p) => p.dflt === undefined).length;
      const want = need === ps.length ? `${ps.length}` : tr('de {need} à {n}', { need, n: ps.length });
      throw new PyError(argsMessage(f.name, want, ps.length > 1, args.length), line);
    }
    if (this.depth >= this.maxDepth) throw new PyError(RECURSION, line, 'limit');
    const scope = { fn: f, vars: new Map() };
    ps.forEach((p, i) => scope.vars.set(p.name, i < args.length ? args[i] : p.dflt));
    this.depth++;
    const prev = this.line;
    try {
      const r = this.execBlock(f.body, scope);
      return r && r.sig === 'return' ? r.value : null;
    } finally {
      this.depth--;
      this.line = prev;
    }
  }
}

// Runs a program; never throws.
// → {ok, interp, output, error: {message, line, kind, text}, pending, trace}
// options: maxSteps, prelude, stdin, stdinTimes, files, seed, trace (see
// Interp). When the program stops at an input() with nothing left to
// read, error.kind is 'input' and pending is the question on screen.
export function runProgram(src, { prelude, ...options } = {}) {
  const it = new Interp(options);
  try {
    if (prelude) it.run(prelude);
    it.run(src);
    it.flush();
    return { ok: true, interp: it, output: it.output, error: null, pending: null, trace: it.traceLog };
  } catch (e) {
    const error = errorOf(e);
    const pending = error.kind === 'input' ? it.partial : null;
    if (pending === null) it.flush();
    return { ok: false, interp: it, output: it.output, error, pending, trace: it.traceLog };
  }
}

export function errorOf(e) {
  if (e instanceof PyError) return { message: e.message, line: e.line, kind: e.kind, text: e.text };
  if (e instanceof RangeError) return { message: RECURSION, line: null, kind: 'limit', text: RECURSION };
  return { message: String(e?.message || e), line: null, kind: 'error', text: String(e?.message || e) };
}

export { repr };
