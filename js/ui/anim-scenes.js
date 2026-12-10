// The animated explanations (player and stage: js/ui/anim.js). Each scene
// takes its numbers as arguments, so the same film explains the rule of a
// skill (intro card) and the numbers of one question (animForItem).
//
// Captions are French, translated by t().

import { defineScene, C, W } from './anim.js';
import { t } from '../i18n.js';
import './anim-scenes-py.js';

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const lcm = (a, b) => (a * b) / gcd(a, b);
// A fraction in a caption.
const fr = (n, d) => `<span class="m"><span class="m-frac"><span class="m-n">${n}</span><span class="m-d">${d}</span></span></span>`;
const b = (s) => `<b>${s}</b>`;

// A bar cut into equal parts: cells (hidden, to colour), cut lines (hidden).
function bar(S, x, y, w, hgt, parts, fill = C.blue) {
  const cw = w / parts;
  const cells = Array.from({ length: parts }, (_, i) => S.el('rect', { x: x + i * cw, y, width: cw, height: hgt, fill, opacity: 0 }));
  const lines = Array.from({ length: parts - 1 }, (_, i) => S.el('line', { x1: x + (i + 1) * cw, x2: x + (i + 1) * cw, y1: y, y2: y + hgt, stroke: C.ink, 'stroke-width': 1.5, opacity: 0 }));
  const outline = S.el('rect', { x, y, width: w, height: hgt, fill: 'none', stroke: C.ink, 'stroke-width': 2, rx: 3 });
  return { cells, lines, outline, cw, x, y, w, h: hgt, parts };
}
// More cut lines on a bar: each part cut in k (dashed).
function recut(S, B, k) {
  const out = [];
  const cw = B.w / (B.parts * k);
  for (let i = 1; i < B.parts * k; i++) {
    if (i % k === 0) continue;
    out.push(S.el('line', { x1: B.x + i * cw, x2: B.x + i * cw, y1: B.y, y2: B.y + B.h, stroke: C.yellow, 'stroke-width': 1.3, 'stroke-dasharray': '4 3', opacity: 0 }));
  }
  return out;
}
// A number line from lo to hi with a tick every 1/den: {x(v), g}.
function numberLine(S, x0, x1, y, lo, hi, den = 1, { labels = true } = {}) {
  const g = S.el('g', { opacity: 0 });
  const X = (v) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);
  S.el('line', { x1: x0 - 8, x2: x1 + 8, y1: y, y2: y, stroke: C.line, 'stroke-width': 2 }, g);
  for (let k = lo * den; k <= hi * den; k++) {
    const whole = k % den === 0;
    S.el('line', { x1: X(k / den), x2: X(k / den), y1: y - (whole ? 8 : 4), y2: y + (whole ? 8 : 4), stroke: C.line, 'stroke-width': whole ? 2 : 1.2 }, g);
    if (whole && labels) S.text(X(k / den), y + 20, String(k / den).replace('-', '−'), { 'font-size': 12, fill: C.line }, g);
  }
  return { g, x: X, y };
}
const sector = (cx, cy, r, a0, a1) => {
  const p = (a) => `${cx + r * Math.sin(a)},${cy - r * Math.cos(a)}`;
  return `M${cx},${cy} L${p(a0)} A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)} Z`;
};

// ---------- a fraction: parts of a whole ----------

defineScene('frac-parts', ({ n = 3, d = 4 }) => {
  let B; let F; let NL; let dot; let disc;
  return {
    setup(S) {
      B = bar(S, 30, 22, 230, 44, d);
      B.outline.setAttribute('opacity', 0);
      F = S.frac(310, 44, n, d, { size: 26 });
      [F.num, F.den, F.bar].forEach((e) => e.setAttribute('opacity', 0));
      F.num.setAttribute('fill', C.blue);
      F.den.setAttribute('fill', C.yellow);
      NL = numberLine(S, 40, 250, 108, 0, 1, d);
      dot = S.el('circle', { cx: NL.x(0), cy: 108, r: 6, fill: C.blue, opacity: 0 });
      disc = S.el('g', { opacity: 0 });
      for (let i = 0; i < d; i++) S.el('path', { d: sector(310, 150, 42, (i / d) * 2 * Math.PI, ((i + 1) / d) * 2 * Math.PI), fill: i < n ? C.blue : 'none', stroke: C.ink, 'stroke-width': 1.5 }, disc);
    },
    steps: [
      { say: t('Voici un {tout} : une barre entière.', { tout: b(t('tout')) }), run: (S) => S.show(B.outline) },
      {
        say: t('On la coupe en {d} parts {eq}. Ce nombre s\'écrit en bas : c\'est le {den}.', { d, eq: b(t('égales')), den: `<b style="color:${C.orange}">${t('dénominateur')}</b>` }),
        async run(S) { await S.each(B.lines, (l) => S.show(l, 250)); await Promise.all([S.show(F.bar), S.show(F.den)]); },
      },
      {
        say: t('On en prend {n}. Ce nombre s\'écrit en haut : c\'est le {num}.', { n, num: `<b style="color:${C.blue}">${t('numérateur')}</b>` }),
        async run(S) {
          await S.show(F.num, 200);
          await S.each(B.cells.slice(0, n), async (c, i) => { S.say(F.num, i + 1); await S.show(c, 300); }, 200);
          S.say(F.num, n);
        },
      },
      {
        say: t('Sur la droite graduée : {n} pas de {u} en partant de 0.', { n, u: fr(1, d) }),
        async run(S) {
          await S.show(NL.g);
          await S.show(dot, 200);
          for (let k = 1; k <= n; k++) await S.to(dot, { cx: NL.x(k / d) }, 380);
        },
      },
      { say: t('Et sur un disque : toujours {n} parts sur {d}. Trois dessins, un seul nombre : {f}.', { n, d, f: fr(n, d) }), run: (S) => S.show(disc, 700) },
    ],
  };
});

// ---------- a fraction on the number line, beyond 1 ----------

defineScene('frac-numline', ({ n = 5, d = 4 }) => {
  const hi = Math.max(1, Math.ceil(n / d));
  let NL; let dot; let F; let arcs; let whole;
  return {
    setup(S) {
      NL = numberLine(S, 30, 330, 120, 0, hi, d);
      NL.g.setAttribute('opacity', 1);
      arcs = Array.from({ length: n }, (_, k) => {
        const x0 = NL.x(k / d); const x1 = NL.x((k + 1) / d);
        return S.el('path', { d: `M${x0},112 Q${(x0 + x1) / 2},${112 - Math.min(34, (x1 - x0) * 0.9)} ${x1},112`, fill: 'none', stroke: C.yellow, 'stroke-width': 2, opacity: 0 });
      });
      dot = S.el('circle', { cx: NL.x(0), cy: 120, r: 6.5, fill: C.blue });
      F = S.frac(180, 48, 0, d, { size: 24, opacity: 0 });
      whole = S.text(180, 185, '', { 'font-size': 15, fill: C.green, opacity: 0 });
    },
    steps: [
      { say: t('Entre deux nombres entiers, on coupe en {d} parts égales : chaque petit pas vaut {u}.', { d, u: fr(1, d) }), run: (S) => S.show(F.g) },
      {
        say: t('On avance de {n} pas depuis 0 : on arrive à {f}.', { n, f: fr(n, d) }),
        async run(S) {
          for (let k = 1; k <= n; k++) {
            S.say(F.num, k);
            await Promise.all([S.show(arcs[k - 1], 200), S.to(dot, { cx: NL.x(k / d) }, 340)]);
          }
        },
      },
      {
        say: n > d
          ? t('{f} dépasse 1 : c\'est {q} entier(s) et {r}.', { f: fr(n, d), q: Math.floor(n / d), r: n % d ? fr(n % d, d) : '0' })
          : t('{f} est entre 0 et 1 : plus petit qu\'un tout.', { f: fr(n, d) }),
        async run(S) {
          S.say(whole, n > d ? `${n}/${d} = ${Math.floor(n / d)}${n % d ? ` + ${n % d}/${d}` : ''}` : `0 < ${n}/${d} ${n === d ? '=' : '<'} 1`);
          await S.show(whole);
        },
      },
    ],
  };
});

// ---------- one point, several fractions: the line cut finer ----------
// The point n/d stays where it is; each unit is cut again (into d·k), the
// steps up to the point are counted again: n/d = nk/dk = … (5/2 = 10/4 =
// 15/6, 1/1 = 2/2 = 3/3). ks: the k after 1.

defineScene('frac-numline-equiv', ({ n = 5, d = 2, ks = [2, 3] }) => {
  const hi = Math.floor(n / d) + 1;
  const levels = [1, ...ks];
  const colour = [C.blue, C.yellow, C.violet, C.green];
  const Y = 132;
  const whole = n % d === 0 ? n / d : null;
  let NL; let dot; let ticks; let arcs; let F; let eqs; let last;
  return {
    setup(S) {
      NL = numberLine(S, 34, 326, Y, 0, hi, 1);
      NL.g.setAttribute('opacity', 1);
      // Per level: the small ticks (not on a whole number) and the steps.
      ticks = levels.map((k, j) => {
        const g = S.el('g', { opacity: 0 });
        const D = d * k;
        for (let i = 1; i < hi * D; i++) {
          if (i % D) S.el('line', { x1: NL.x(i / D), x2: NL.x(i / D), y1: Y - 6, y2: Y + 6, stroke: colour[j], 'stroke-width': 1.6 }, g);
        }
        return g;
      });
      arcs = levels.map((k, j) => {
        const D = d * k;
        return Array.from({ length: n * k }, (_, i) => {
          const x0 = NL.x(i / D); const x1 = NL.x((i + 1) / D);
          return S.el('path', { d: `M${x0},${Y - 8} Q${(x0 + x1) / 2},${Y - 8 - Math.min(30, (x1 - x0) * 0.9)} ${x1},${Y - 8}`, fill: 'none', stroke: colour[j], 'stroke-width': 2, opacity: 0 });
        });
      });
      dot = S.el('circle', { cx: NL.x(0), cy: Y, r: 7, fill: C.ink, stroke: C.bg, 'stroke-width': 2 });
      // The fractions in a row at the top: n/d = nk/dk = … (= the whole number).
      const m = levels.length + (whole != null ? 1 : 0);
      const gap = Math.min(78, 300 / Math.max(1, m - 1));
      const x = (j) => 180 - ((m - 1) * gap) / 2 + j * gap;
      F = levels.map((k, j) => S.frac(x(j), 46, j ? 0 : n * k, d * k, { size: 22, fill: colour[j], opacity: 0 }));
      eqs = Array.from({ length: m - 1 }, (_, j) => S.text(x(j) + gap / 2, 46, '=', { 'font-size': 22, opacity: 0 }));
      last = whole != null ? S.text(x(m - 1), 46, String(whole), { 'font-size': 24, 'font-weight': 700, fill: C.green, opacity: 0 }) : null;
    },
    steps: [
      {
        say: d === 1
          ? t('Sur la droite, un pas d\'une graduation à la suivante vaut {u} = 1.', { u: fr(1, 1) })
          : t('Chaque unité est coupée en {d} parts égales : un petit pas vaut {u}.', { d, u: fr(1, d) }),
        async run(S) { await S.show(ticks[0]); F[0].set(0, d); await S.show(F[0].g); },
      },
      {
        say: t('On avance de {n} pas depuis 0 : le point est à {f}.', { n, f: fr(n, d) }),
        async run(S) {
          for (let i = 1; i <= n; i++) {
            F[0].set(i, d);
            await Promise.all([S.show(arcs[0][i - 1], 160), S.to(dot, { cx: NL.x(i / d) }, 300)]);
          }
        },
      },
      ...ks.map((k, idx) => {
        const j = idx + 1;
        return {
          say: d === 1
            ? t('On coupe chaque unité en {k} : un petit pas vaut {u}. Le point ne bouge pas, mais on compte {N} pas : {g}.', { k, u: fr(1, k), N: n * k, g: fr(n * k, d * k) })
            : t('On coupe chaque {u} en {k} : une unité a maintenant {D} parts. Le point ne bouge pas, mais on compte {N} pas : {g}.', { u: fr(1, d), k, D: d * k, N: n * k, g: fr(n * k, d * k) }),
          async run(S) {
            await Promise.all([S.hide(ticks[j - 1], 300), ...arcs[j - 1].map((a) => S.hide(a, 300))]);
            await S.show(ticks[j], 500);
            await Promise.all([S.show(eqs[j - 1], 250), S.show(F[j].g, 250)]);
            for (let i = 1; i <= n * k; i++) {
              F[j].set(i, d * k);
              await S.show(arcs[j][i - 1], Math.max(50, 600 / (n * k)));
            }
          },
        };
      }),
      {
        say: whole != null
          ? (whole === 1
            ? t('Le point n\'a pas bougé : {chain} = 1. Quand le numérateur est égal au dénominateur, la fraction vaut 1.', { chain: levels.map((k) => fr(n * k, d * k)).join(' = ') })
            : t('Le point n\'a pas bougé : {chain} = {w}. Le numérateur vaut {w} fois le dénominateur.', { chain: levels.map((k) => fr(n * k, d * k)).join(' = '), w: whole }))
          : t('Le point n\'a pas bougé : {chain}. Ce sont des écritures du même nombre : on a multiplié en haut et en bas par le même nombre.', { chain: levels.map((k) => fr(n * k, d * k)).join(' = ') }),
        async run(S) {
          if (last) await Promise.all([S.show(eqs[eqs.length - 1]), S.show(last)]);
          await S.to(dot, { r: 11 }, 250);
          await S.to(dot, { r: 7 }, 250);
        },
      },
    ],
  };
});

// ---------- equal fractions: cutting each part again ----------

defineScene('frac-equiv', ({ n = 1, d = 2, k = 3 }) => {
  let A; let B2; let cuts; let F1; let F2; let eq; let mul;
  return {
    setup(S) {
      A = bar(S, 24, 26, 220, 42, d);
      A.lines.forEach((l) => l.setAttribute('opacity', 1));
      A.cells.slice(0, n).forEach((c) => c.setAttribute('opacity', 1));
      B2 = bar(S, 24, 118, 220, 42, d);
      B2.lines.forEach((l) => l.setAttribute('opacity', 1));
      [...B2.cells, ...B2.lines, B2.outline].forEach((e) => e.setAttribute('opacity', 0));
      cuts = recut(S, B2, k);
      F1 = S.frac(300, 47, n, d, { size: 22 });
      F2 = S.frac(300, 139, n * k, d * k, { size: 22, opacity: 0 });
      eq = S.text(300, 93, '=', { 'font-size': 22, opacity: 0 });
      mul = S.text(336, 93, `×${k}`, { 'font-size': 14, fill: C.yellow, opacity: 0 });
      S.el('line', { x1: 24 + (220 * n) / d, x2: 24 + (220 * n) / d, y1: 20, y2: 166, stroke: C.dim, 'stroke-dasharray': '2 4', 'stroke-width': 1 });
    },
    steps: [
      { say: t('{f} : {n} part(s) sur {d}.', { f: fr(n, d), n, d }), run: (S) => S.wait(300) },
      {
        say: t('La même barre, en dessous. On coupe {each} part en {k}.', { each: b(t('chaque')), k }),
        async run(S) {
          await Promise.all([S.show(B2.outline), ...B2.lines.map((l) => S.show(l)), ...B2.cells.slice(0, n).map((c) => S.show(c))]);
          await S.each(cuts, (l) => S.show(l, 180), 60);
        },
      },
      {
        say: t('Il y a {k} fois plus de parts, et {k} fois plus de parts coloriées : {a} × {k} en haut, {c} × {k} en bas.', { k, a: n, c: d }),
        run: (S) => Promise.all([S.show(F2.g), S.show(mul)]),
      },
      { say: t('La partie coloriée n\'a pas bougé : {f} = {g}. Ce sont deux écritures du même nombre.', { f: fr(n, d), g: fr(n * k, d * k) }), run: (S) => S.show(eq) },
    ],
  };
});

// ---------- simplifying: putting parts back together ----------

defineScene('frac-simplify', ({ n = 3, d = 4, k = 2 }) => {
  let A; let F1; let F2; let arrow; let extra; let groups;
  return {
    setup(S) {
      A = bar(S, 24, 40, 220, 46, d * k);
      A.lines.forEach((l) => l.setAttribute('opacity', 1));
      A.cells.slice(0, n * k).forEach((c) => c.setAttribute('opacity', 1));
      extra = A.lines.filter((_, i) => (i + 1) % k !== 0);
      groups = Array.from({ length: d }, (_, i) => S.el('rect', { x: 24 + (i * 220) / d + 2, y: 36, width: 220 / d - 4, height: 54, fill: 'none', stroke: C.yellow, 'stroke-width': 2, rx: 5, opacity: 0 }));
      F1 = S.frac(290, 63, n * k, d * k, { size: 22 });
      arrow = S.text(180, 130, `÷ ${k}  →`, { 'font-size': 15, fill: C.yellow, opacity: 0 });
      F2 = S.frac(290, 150, n, d, { size: 24, fill: C.green, opacity: 0 });
    },
    steps: [
      { say: t('{f} : {a} parts coloriées sur {c}.', { f: fr(n * k, d * k), a: n * k, c: d * k }), run: (S) => S.wait(300) },
      { say: t('{a} et {c} sont tous les deux dans le livret de {k} : on regroupe les parts {k} par {k}.', { a: n * k, c: d * k, k }), run: (S) => S.each(groups, (g) => S.show(g, 200), 80) },
      {
        say: t('Chaque groupe devient une seule grande part : {a} ÷ {k} = {n} en haut, {c} ÷ {k} = {d} en bas.', { a: n * k, c: d * k, k, n, d }),
        async run(S) {
          await Promise.all([...extra.map((l) => S.hide(l, 500)), ...groups.map((g) => S.hide(g, 500)), S.show(arrow)]);
          await S.show(F2.g);
        },
      },
      { say: t('La partie coloriée est la même : {f} = {g}, avec des nombres plus petits. C\'est {s}.', { f: fr(n * k, d * k), g: fr(n, d), s: b(t('simplifier')) }), run: (S) => S.wait(200) },
    ],
  };
});

// ---------- adding fractions ----------

// a/b ± c/d. Same denominators: the parts are counted together. Different
// ones: both bars are cut again into parts of the same size first.
defineScene('frac-add', ({ a = 2, b: den1 = 3, c = 1, d: den2 = 4, sub = false }) => {
  const m = lcm(den1, den2);
  const k1 = m / den1; const k2 = m / den2;
  const A1 = a * k1; const C1 = c * k2;
  const res = sub ? A1 - C1 : A1 + C1;
  const same = den1 === den2;
  const fits = res >= 0 && res <= m;
  let B1; let B2; let cut1; let cut2; let F1; let F2; let op; let R; let eq; let movers; let warn;
  const steps = [];
  const scene = {
    setup(S) {
      B1 = bar(S, 20, 24, 216, 40, den1, C.blue);
      B2 = bar(S, 20, 96, 216, 40, den2, C.yellow);
      for (const [B, n] of [[B1, a], [B2, c]]) {
        B.lines.forEach((l) => l.setAttribute('opacity', 1));
        B.cells.slice(0, n).forEach((x) => x.setAttribute('opacity', 1));
      }
      cut1 = recut(S, B1, k1);
      cut2 = recut(S, B2, k2);
      F1 = S.frac(280, 44, a, den1, { size: 20, fill: C.blue });
      F2 = S.frac(280, 116, c, den2, { size: 20, fill: C.yellow });
      op = S.text(252, 116, sub ? '−' : '+', { 'font-size': 20 });
      eq = S.text(252, 180, '=', { 'font-size': 20, opacity: 0 });
      R = S.frac(280, 180, res, m, { size: 22, fill: C.green, opacity: 0 });
      warn = S.text(128, 80, '≠', { 'font-size': 20, fill: C.red, opacity: 0 });
      // The small parts of the second bar, to slide onto the first one.
      const cw = 216 / m;
      movers = Array.from({ length: C1 }, (_, i) => S.el('rect', { x: 20 + i * cw + 0.8, y: 97, width: cw - 1.6, height: 38, fill: C.yellow, opacity: 0 }));
    },
    steps,
  };
  if (same) {
    steps.push({ say: t('Les deux barres sont coupées en {d} : les parts ont {same}. On peut les compter ensemble.', { d: den1, same: b(t('la même taille')) }), run: (S) => S.wait(300) });
  } else {
    steps.push({
      say: t('Des {x} et des {y} : les parts n\'ont {no}. On ne peut pas les compter ensemble.', { x: fr(1, den1), y: fr(1, den2), no: b(t('pas la même taille')) }),
      async run(S) { await S.show(warn); },
    });
    steps.push({
      say: t('On recoupe pour avoir les mêmes parts : {m} est dans le livret de {x} et de {y}. En haut, chaque part est coupée en {k} : {f} = {g}.', { m, x: den1, y: den2, k: k1, f: fr(a, den1), g: fr(A1, m) }),
      async run(S) { await S.hide(warn, 200); await S.each(cut1, (l) => S.show(l, 160), 40); F1.set(A1, m); },
    });
    steps.push({
      say: t('En bas, chaque part est coupée en {k} : {f} = {g}. Maintenant, toutes les parts sont des {u}.', { k: k2, f: fr(c, den2), g: fr(C1, m), u: fr(1, m) }),
      async run(S) { await S.each(cut2, (l) => S.show(l, 160), 40); F2.set(C1, m); },
    });
  }
  steps.push({
    say: sub
      ? t('On enlève {c} parts des {a} : il en reste {r}.', { c: C1, a: A1, r: res })
      : t('On compte toutes les parts coloriées : {a} + {c} = {r}.', { a: A1, c: C1, r: res }),
    async run(S) {
      if (!fits) { await S.wait(200); return; }
      const cw = 216 / m;
      if (sub) {
        // The last C1 coloured parts of the first bar go away.
        const gone = Array.from({ length: C1 }, (_, i) => S.el('rect', { x: 20 + (A1 - 1 - i) * cw, y: 24, width: cw, height: 40, fill: C.bg, opacity: 0 }));
        await S.each(gone, (g) => S.to(g, { opacity: 0.85 }, 200), 60);
        return;
      }
      B2.cells.forEach((x) => x.setAttribute('opacity', 0.25));
      movers.forEach((r) => r.setAttribute('opacity', 1));
      await S.each(movers, (r, i) => S.to(r, { x: 20 + (A1 + i) * cw + 0.8, y: 25 }, 420), 40);
    },
  });
  steps.push({
    say: t('Le résultat : {r}. On a compté des parts : le numérateur change, {den} (la taille des parts).', { r: fr(res, m), den: b(t('pas le dénominateur')) }),
    run: (S) => Promise.all([S.show(eq), S.show(R.g)]),
  });
  return scene;
});

// ---------- a fraction of a quantity ----------

defineScene('frac-of', ({ n = 2, d = 3, q = 12 }) => {
  const g = q / d;
  const cols = Math.min(q, 8);
  let dots; let frames; let label;
  const home = (i) => ({ cx: 60 + (i % cols) * 28 + (W - 120 - (cols - 1) * 28) / 2, cy: 40 + Math.floor(i / cols) * 26 });
  const gw = Math.min(90, 300 / d);
  const perRow = Math.min(g, Math.max(1, Math.floor((gw - 14) / 20)));
  const inGroup = (i) => {
    const grp = Math.floor(i / g); const j = i % g;
    return { cx: 30 + grp * gw + 16 + (j % perRow) * 20, cy: 124 + Math.floor(j / perRow) * 20 };
  };
  return {
    setup(S) {
      frames = Array.from({ length: d }, (_, i) => S.el('rect', { x: 30 + i * gw + 3, y: 108, width: gw - 6, height: Math.ceil(g / perRow) * 20 + 12, rx: 8, fill: 'none', stroke: C.line, 'stroke-width': 1.5, opacity: 0 }));
      dots = Array.from({ length: q }, (_, i) => S.el('circle', { ...home(i), r: 8, fill: C.blue }));
      label = S.text(W / 2, 204, '', { 'font-size': 15, fill: C.green, opacity: 0 });
    },
    steps: [
      { say: t('{q} objets. On en veut les {f}.', { q, f: fr(n, d) }), run: (S) => S.wait(300) },
      {
        say: t('Le dénominateur dit de partager en {d} groupes égaux : {q} ÷ {d} = {g} par groupe.', { d, q, g }),
        async run(S) {
          await Promise.all(frames.map((f) => S.show(f, 300)));
          await S.each(dots, (c, i) => S.to(c, inGroup(i), 260), 15);
        },
      },
      {
        say: t('Le numérateur dit d\'en prendre {n} : {n} × {g} = {r}.', { n, g, r: n * g }),
        async run(S) {
          dots.forEach((c, i) => { if (i < n * g) c.setAttribute('fill', C.yellow); else c.setAttribute('opacity', 0.35); });
          frames.forEach((f, i) => { if (i < n) { f.setAttribute('stroke', C.yellow); f.setAttribute('stroke-width', 2.5); } });
          S.say(label, `${n}/${d} × ${q} = ${n * g}`);
          await S.show(label);
        },
      },
    ],
  };
});

// ---------- multiplying fractions: a part of a part ----------

defineScene('frac-mul', ({ a = 2, b: den1 = 3, c = 1, d: den2 = 4 }) => {
  const X = 105; const Y = 14; const L = 150;
  let v; let hl; let colsFill; let rowsFill; let over; let F;
  return {
    setup(S) {
      colsFill = S.el('rect', { x: X, y: Y, width: (L * a) / den1, height: L, fill: C.blue, opacity: 0 });
      rowsFill = S.el('rect', { x: X, y: Y, width: L, height: (L * c) / den2, fill: C.yellow, opacity: 0 });
      over = S.el('rect', { x: X, y: Y, width: (L * a) / den1, height: (L * c) / den2, fill: C.green, stroke: C.ink, 'stroke-width': 2.5, opacity: 0 });
      v = Array.from({ length: den1 - 1 }, (_, i) => S.el('line', { x1: X + ((i + 1) * L) / den1, x2: X + ((i + 1) * L) / den1, y1: Y, y2: Y + L, stroke: C.ink, 'stroke-width': 1.3, opacity: 0 }));
      hl = Array.from({ length: den2 - 1 }, (_, i) => S.el('line', { y1: Y + ((i + 1) * L) / den2, y2: Y + ((i + 1) * L) / den2, x1: X, x2: X + L, stroke: C.ink, 'stroke-width': 1.3, opacity: 0 }));
      S.el('rect', { x: X, y: Y, width: L, height: L, fill: 'none', stroke: C.ink, 'stroke-width': 2 });
      S.frac(52, 80, a, den1, { size: 20, fill: C.blue });
      S.text(52, 118, '×', { 'font-size': 18 });
      S.frac(52, 156, c, den2, { size: 20, fill: C.yellow });
      F = S.frac(308, 100, a * c, den1 * den2, { size: 24, fill: C.green, opacity: 0 });
    },
    steps: [
      {
        say: t('Un carré entier. On en colorie les {f} : {b} colonnes, on en prend {a}.', { f: fr(a, den1), b: den1, a }),
        async run(S) { await S.each(v, (l) => S.show(l, 200), 60); await S.to(colsFill, { opacity: 0.55 }, 500); },
      },
      {
        say: t('« × {f} » veut dire « les {f} {of} » : on coupe en {d} lignes, et on en garde {c}.', { f: fr(c, den2), of: b(t('de cette partie')), d: den2, c }),
        async run(S) { await S.each(hl, (l) => S.show(l, 200), 60); await S.to(rowsFill, { opacity: 0.4 }, 500); },
      },
      {
        say: t('Le carré est coupé en {b} × {d} = {t} petites cases. La partie coloriée deux fois en a {a} × {c} = {n}.', { b: den1, d: den2, t: den1 * den2, a, c, n: a * c }),
        run: (S) => S.to(over, { opacity: 0.95 }, 600),
      },
      { say: t('Donc {x} × {y} = {r} : numérateur × numérateur, dénominateur × dénominateur.', { x: fr(a, den1), y: fr(c, den2), r: fr(a * c, den1 * den2) }), run: (S) => S.show(F.g) },
    ],
  };
});

// ---------- dividing by a fraction: how many times does it fit? ----------

defineScene('frac-div', ({ k = 3, d = 2 }) => {
  const bw = Math.min(96, 300 / k);
  let bars; let cuts; let count; let pieces; let resT;
  return {
    setup(S) {
      bars = Array.from({ length: k }, (_, i) => bar(S, 30 + i * (bw + 8), 40, bw, 44, d));
      cuts = bars.flatMap((B) => B.lines);
      pieces = bars.flatMap((B) => B.cells);
      count = S.text(W / 2, 140, '', { 'font-size': 26, 'font-weight': 700, fill: C.yellow, opacity: 0 });
      resT = S.text(W / 2, 185, `${k} ÷ 1/${d} = ${k} × ${d} = ${k * d}`, { 'font-size': 15, fill: C.green, opacity: 0 });
    },
    steps: [
      { say: t('{k} ÷ {u}, c\'est demander : « combien de fois {u} tient-il dans {k} ? »', { k, u: fr(1, d) }), run: (S) => S.wait(300) },
      { say: t('On coupe chaque entier en {d} : chaque morceau vaut {u}.', { d, u: fr(1, d) }), run: (S) => S.each(cuts, (l) => S.show(l, 200), 60) },
      {
        say: t('On compte les morceaux : il y en a {d} dans chaque entier, donc {k} × {d} = {r}.', { d, k, r: k * d }),
        async run(S) {
          await S.show(count, 150);
          await S.each(pieces, async (c, i) => { c.setAttribute('fill', i % 2 ? C.violet : C.blue); S.say(count, i + 1); await S.show(c, 160); }, 70);
        },
      },
      { say: t('Diviser par {u}, c\'est {m}. Diviser par une fraction, c\'est multiplier par son inverse.', { u: fr(1, d), m: b(t('multiplier par {d}', { d })) }), run: (S) => S.show(resT) },
    ],
  };
});

// ---------- multiplication: rows, columns, a rectangle ----------

defineScene('mul-array', ({ a = 3, b: cols = 4 }) => {
  const rows = a;
  const sp = Math.min(24, 260 / cols, 150 / rows);
  const x0 = (W - (cols - 1) * sp) / 2; const y0 = 26;
  const split = rows > 5 ? 5 : cols > 5 ? 0 : 0;
  let dots; let total; let rect; let la; let lb; let bandTop; let bandBottom; let splitText;
  return {
    setup(S) {
      bandTop = S.el('rect', { x: x0 - sp / 2, y: y0 - sp / 2, width: cols * sp, height: (split || rows) * sp, fill: C.blue, opacity: 0, rx: 6 });
      bandBottom = S.el('rect', { x: x0 - sp / 2, y: y0 - sp / 2 + split * sp, width: cols * sp, height: (rows - split) * sp, fill: C.orange, opacity: 0, rx: 6 });
      dots = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => S.el('circle', { cx: x0 + c * sp, cy: y0 + r * sp, r: sp * 0.32, fill: C.blue, opacity: 0 })));
      rect = S.el('rect', { x: x0 - sp / 2, y: y0 - sp / 2, width: cols * sp, height: rows * sp, fill: 'none', stroke: C.yellow, 'stroke-width': 2, rx: 6, opacity: 0 });
      la = S.text(x0 - sp / 2 - 14, y0 + ((rows - 1) * sp) / 2, String(rows), { 'font-size': 16, fill: C.yellow, opacity: 0 });
      lb = S.text(x0 + ((cols - 1) * sp) / 2, y0 + rows * sp - sp / 2 + 14, String(cols), { 'font-size': 16, fill: C.yellow, opacity: 0 });
      total = S.text(W - 36, y0 + 10, '', { 'font-size': 22, 'font-weight': 700, fill: C.green, opacity: 0 });
      splitText = S.text(W / 2, 204, '', { 'font-size': 14, fill: C.ink, opacity: 0 });
    },
    steps: [
      {
        say: t('{a} × {b} : {a} rangées de {b}. On compte de {b} en {b}.', { a: rows, b: cols }),
        async run(S) {
          await S.show(total, 100);
          await S.each(dots, async (row, r) => { S.say(total, (r + 1) * cols); await Promise.all(row.map((d) => S.show(d, 220))); }, 180);
        },
      },
      {
        say: t('Regarde les colonnes : {b} colonnes de {a}. C\'est le même tas : {a} × {b} = {b} × {a}.', { a: rows, b: cols }),
        async run(S) {
          for (let c = 0; c < cols; c++) {
            dots.forEach((row) => row[c].setAttribute('fill', c % 2 ? C.violet : C.blue));
            await S.wait(90);
          }
        },
      },
      {
        say: t('Les points remplissent un rectangle de {a} sur {b} : multiplier, c\'est calculer une {aire}.', { a: rows, b: cols, aire: b(t('aire')) }),
        run: (S) => Promise.all([S.show(rect), S.show(la), S.show(lb)]),
      },
      {
        say: split
          ? t('Astuce : on coupe en deux rectangles faciles. {a} × {b} = 5 × {b} + {r} × {b} = {x} + {y} = {p}.', { a: rows, b: cols, r: rows - 5, x: 5 * cols, y: (rows - 5) * cols, p: rows * cols })
          : t('{a} × {b} = {p}.', { a: rows, b: cols, p: rows * cols }),
        async run(S) {
          if (split) {
            await Promise.all([S.to(bandTop, { opacity: 0.3 }, 400), S.to(bandBottom, { opacity: 0.35 }, 400)]);
            S.say(splitText, `5 × ${cols} + ${rows - 5} × ${cols} = ${5 * cols} + ${(rows - 5) * cols} = ${rows * cols}`);
          } else S.say(splitText, `${rows} × ${cols} = ${cols} × ${rows} = ${rows * cols}`);
          await S.show(splitText);
        },
      },
    ],
  };
});

// ---------- a square and its side (squares, square roots) ----------

defineScene('square', ({ side = 7, root = false }) => {
  const n = side * side;
  const u = Math.min(22, 160 / side);
  const x0 = (W - side * u) / 2; const y0 = 16;
  let cells; let ls; let area; let out;
  return {
    setup(S) {
      cells = Array.from({ length: n }, (_, i) => S.el('rect', { x: x0 + (i % side) * u + 0.6, y: y0 + Math.floor(i / side) * u + 0.6, width: u - 1.2, height: u - 1.2, fill: C.blue, opacity: root ? 0.9 : 0 }));
      out = S.el('rect', { x: x0, y: y0, width: side * u, height: side * u, fill: 'none', stroke: C.ink, 'stroke-width': 2 });
      ls = [S.text(x0 - 16, y0 + (side * u) / 2, root ? '?' : String(side), { 'font-size': 17, fill: C.yellow }),
        S.text(x0 + (side * u) / 2, y0 + side * u + 16, root ? '?' : String(side), { 'font-size': 17, fill: C.yellow })];
      area = S.text(x0 + side * u + 44, y0 + (side * u) / 2, root ? String(n) : '', { 'font-size': 22, 'font-weight': 700, fill: C.green, opacity: root ? 1 : 0 });
    },
    steps: root ? [
      { say: t('Un carré d\'aire {n}. Quelle est la longueur de son côté ?', { n }), run: (S) => S.wait(300) },
      {
        say: t('On cherche le nombre qui, multiplié par lui-même, donne {n} : {s} × {s} = {n}.', { n, s: side }),
        async run(S) { ls.forEach((l) => S.say(l, side)); await S.wait(300); },
      },
      { say: t('Ce côté s\'appelle la {r} de {n} : √{n} = {s}. La racine défait le carré.', { r: b(t('racine carrée')), n, s: side }), run: (S) => S.wait(200) },
    ] : [
      { say: t('Un carré de côté {s}.', { s: side }), run: (S) => S.wait(300) },
      {
        say: t('Son aire : {s} rangées de {s} petits carrés, {s} × {s} = {n}.', { s: side, n }),
        async run(S) {
          await S.show(area, 100);
          for (let r = 0; r < side; r++) {
            S.say(area, (r + 1) * side);
            await Promise.all(cells.slice(r * side, (r + 1) * side).map((c) => S.to(c, { opacity: 0.9 }, 160)));
          }
        },
      },
      { say: t('« {s} au carré » s\'écrit {s}² : c\'est vraiment l\'aire d\'un carré. {s}² = {n}.', { s: side, n }), run: (S) => S.wait(200) },
    ],
  };
});

// ---------- signed numbers: moving on the number line ----------

defineScene('numline-move', ({ a = 3, b: move = -5, sub = false }) => {
  const step = sub ? -move : move;
  const end = a + step;
  const lo = Math.min(-2, a, end, a + move) - 1; const hi = Math.max(2, a, end, a + move) + 1;
  let NL; let dot; let arrow; let ghost; let label;
  const arc = (S, x0, x1, color, up = 1) => S.el('path', { d: `M${x0},${118 - up * 8} Q${(x0 + x1) / 2},${118 - up * 46} ${x1},${118 - up * 8}`, fill: 'none', stroke: color, 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0, 'marker-end': 'none' });
  return {
    setup(S) {
      NL = numberLine(S, 26, 334, 120, lo, hi, 1);
      NL.g.setAttribute('opacity', 1);
      S.el('line', { x1: NL.x(0), x2: NL.x(0), y1: 106, y2: 134, stroke: C.yellow, 'stroke-width': 2.5 });
      ghost = arc(S, NL.x(a), NL.x(a + move), C.dim, -1);
      arrow = arc(S, NL.x(a), NL.x(end), step >= 0 ? C.green : C.red, 1);
      dot = S.el('circle', { cx: NL.x(a), cy: 120, r: 7, fill: C.blue });
      label = S.text(W / 2, 30, '', { 'font-size': 18, 'font-weight': 700, opacity: 0 });
    },
    steps: [
      { say: t('On part de {a} sur la droite. Les négatifs sont à gauche de 0.', { a: String(a).replace('-', '−') }), run: (S) => S.wait(300) },
      ...(sub ? [{
        say: t('Soustraire {m}, c\'est faire le {c} de « ajouter {m} » : on {add}.', { m: `(${String(move).replace('-', '−')})`, c: b(t('contraire')), add: b(t('ajoute son opposé')) }),
        async run(S) { await S.to(ghost, { opacity: 0.8 }, 400); },
      }] : []),
      {
        say: step >= 0
          ? t('Ajouter {n}, c\'est {dir} de {n}.', { n: Math.abs(step), dir: b(t('avancer vers la droite')) })
          : t('Ajouter (−{n}), c\'est {dir} de {n}.', { n: Math.abs(step), dir: b(t('reculer vers la gauche')) }),
        async run(S) { await Promise.all([S.show(arrow, 300), S.to(dot, { cx: NL.x(end) }, 900)]); },
      },
      {
        say: t('On arrive à {r}.', { r: b(String(end).replace('-', '−')) }),
        async run(S) {
          const m = move < 0 ? `(−${-move})` : String(move);
          S.say(label, `${String(a).replace('-', '−')} ${sub ? '−' : '+'} ${m} = ${String(end).replace('-', '−')}`);
          await S.show(label);
        },
      },
    ],
  };
});

// ---------- powers: multiplying again and again ----------

defineScene('pow-growth', ({ a = 2, n = 5 }) => {
  const vals = Array.from({ length: n }, (_, i) => a ** (i + 1));
  const max = vals[n - 1];
  const bw = Math.min(38, 250 / n);
  const base = 170; const top = 24;
  const hOf = (v) => Math.max(3, ((base - top) * v) / max);
  let bars; let labels; let wrong; let wrongL; let arrows;
  return {
    setup(S) {
      S.el('line', { x1: 24, x2: 336, y1: base, y2: base, stroke: C.line, 'stroke-width': 1.5 });
      bars = vals.map((v, i) => S.el('rect', { x: 36 + i * (bw + 12), y: base, width: bw, height: 0, fill: C.blue, rx: 3 }));
      labels = vals.map((v, i) => S.text(36 + i * (bw + 12) + bw / 2, base - hOf(v) - 10, String(v), { 'font-size': 13, opacity: 0 }));
      vals.forEach((v, i) => S.text(36 + i * (bw + 12) + bw / 2, base + 16, `${a}${'¹²³⁴⁵⁶⁷⁸'[i]}`, { 'font-size': 13, fill: C.yellow }));
      arrows = vals.slice(1).map((v, i) => S.text(36 + i * (bw + 12) + bw + 6, base + 34, `×${a}`, { 'font-size': 10, fill: C.dim, opacity: 0 }));
      wrong = S.el('rect', { x: 36 + n * (bw + 12), y: base - hOf(a * n), width: bw, height: hOf(a * n), fill: C.red, rx: 3, opacity: 0 });
      wrongL = S.text(36 + n * (bw + 12) + bw / 2, base - hOf(a * n) - 22, `${a} × ${n} = ${a * n}`, { 'font-size': 11, fill: C.red, opacity: 0 });
    },
    steps: [
      {
        say: t('Une puissance, c\'est multiplier le même nombre plusieurs fois. À chaque pas, on multiplie encore par {a}.', { a }),
        async run(S) {
          for (let i = 0; i < n; i++) {
            await S.to(bars[i], { y: base - hOf(vals[i]), height: hOf(vals[i]) }, 420);
            await S.show(labels[i], 120);
            if (arrows[i]) await S.show(arrows[i], 100);
          }
        },
      },
      { say: t('{a}{e} = {x} : l\'exposant {n} compte les facteurs, {prod}. Ça grandit très vite !', { a, e: `<sup>${n}</sup>`, n, x: max, prod: Array(n).fill(a).join(' × ') }), run: (S) => S.wait(300) },
      { say: t('Piège : {a}{e} n\'est pas {a} × {n}. {x} contre {y} seulement.', { a, e: `<sup>${n}</sup>`, n, x: max, y: a * n }), run: (S) => Promise.all([S.show(wrong), S.show(wrongL)]) },
    ],
  };
});

// ---------- areas: distributivity and the identities ----------

// A rectangle whose sides are sums: cols [a, b] and rows [c, d] (labels),
// sizes in pixels, the area of each piece, and the formula it shows.
defineScene('area-model', ({ cols = ['x', '2'], rows = ['3'], sizes = [[110, 60], [80]], cells = [['3x', '6']], formula = '3(x + 2) = 3x + 6', intro = null }) => {
  const [cw, rh] = sizes;
  const Wd = cw.reduce((s, x) => s + x, 0); const Hd = rh.reduce((s, x) => s + x, 0);
  const x0 = (W - Wd) / 2 + 10; const y0 = 30;
  const colors = [[C.blue, C.yellow], [C.violet, C.green]];
  const fy = Math.max(204, y0 + Hd + 44);
  let pieces; let cuts; let texts; let f;
  return {
    h: fy + 16,
    setup(S) {
      pieces = []; texts = []; cuts = [];
      let y = y0;
      rows.forEach((r, i) => {
        let x = x0;
        cols.forEach((c, j) => {
          pieces.push(S.el('rect', { x, y, width: cw[j], height: rh[i], fill: colors[i % 2][j % 2], opacity: 0 }));
          texts.push(S.text(x + cw[j] / 2, y + rh[i] / 2, cells[i][j], { 'font-size': 16, 'font-weight': 700, fill: C.bg, opacity: 0 }));
          if (i === 0) S.text(x + cw[j] / 2, y0 - 12, c, { 'font-size': 15, fill: C.yellow });
          x += cw[j];
        });
        S.text(x0 - 16, y + rh[i] / 2, r, { 'font-size': 15, fill: C.yellow });
        y += rh[i];
      });
      let x = x0;
      cw.slice(0, -1).forEach((w) => { x += w; cuts.push(S.el('line', { x1: x, x2: x, y1: y0, y2: y0 + Hd, stroke: C.ink, 'stroke-width': 1.5, 'stroke-dasharray': '5 4', opacity: 0 })); });
      y = y0;
      rh.slice(0, -1).forEach((hh) => { y += hh; cuts.push(S.el('line', { y1: y, y2: y, x1: x0, x2: x0 + Wd, stroke: C.ink, 'stroke-width': 1.5, 'stroke-dasharray': '5 4', opacity: 0 })); });
      S.el('rect', { x: x0, y: y0, width: Wd, height: Hd, fill: 'none', stroke: C.ink, 'stroke-width': 2 });
      S.text(x0 + Wd / 2, y0 + Hd + 18, `(${cols.join(' + ')})`, { 'font-size': 14, fill: C.line });
      f = S.text(W / 2, fy, formula, { 'font-size': 16, 'font-weight': 700, fill: C.green, opacity: 0 });
    },
    steps: [
      { say: intro || t('Un rectangle : son aire, c\'est un côté fois l\'autre. Ici, un côté est une somme.'), run: (S) => S.wait(300) },
      { say: t('On coupe le rectangle là où la somme se sépare. L\'aire totale ne change pas.'), run: (S) => S.each(cuts, (l) => S.show(l, 300), 100) },
      {
        say: t('Chaque morceau a sa propre aire : on multiplie {each} par {each2}.', { each: b(t('chaque terme')), each2: b(t('chaque terme')) }),
        run: (S) => S.each(pieces, async (p, i) => { await S.to(p, { opacity: 0.92 }, 300); await S.show(texts[i], 150); }, 160),
      },
      { say: t('L\'aire du grand rectangle est la somme des morceaux : {f}', { f: b(formula) }), run: (S) => S.show(f) },
    ],
  };
});

// ---------- an equation is a balance ----------

defineScene('balance', ({ a = 1, b: plus = 5, c = 12 }) => {
  const x = (c - plus) / a;
  let boxes; let wb; let wc; let wcT; let eq; let beam;
  return {
    setup(S) {
      // The scale.
      S.el('path', { d: 'M180,186 L166,206 L194,206 Z', fill: C.line });
      beam = S.el('line', { x1: 50, x2: 310, y1: 150, y2: 150, stroke: C.line, 'stroke-width': 4, 'stroke-linecap': 'round' });
      S.el('line', { x1: 180, x2: 180, y1: 150, y2: 188, stroke: C.line, 'stroke-width': 4 });
      S.el('line', { x1: 40, x2: 150, y1: 138, y2: 138, stroke: C.ink, 'stroke-width': 3, 'stroke-linecap': 'round' });
      S.el('line', { x1: 210, x2: 320, y1: 138, y2: 138, stroke: C.ink, 'stroke-width': 3, 'stroke-linecap': 'round' });
      const bw = Math.min(30, 70 / a);
      boxes = Array.from({ length: a }, (_, i) => {
        const g = S.el('g');
        S.el('rect', { x: 44 + i * (bw + 3), y: 136 - bw, width: bw, height: bw, fill: C.blue, rx: 4 }, g);
        S.text(44 + i * (bw + 3) + bw / 2, 136 - bw / 2, 'x', { 'font-size': 14, 'font-style': 'italic', fill: C.bg, 'font-weight': 700 }, g);
        return g;
      });
      wb = S.el('g');
      S.el('circle', { cx: 132, cy: 120, r: 16, fill: C.yellow }, wb);
      S.text(132, 120, String(plus), { 'font-size': 14, fill: C.bg, 'font-weight': 700 }, wb);
      wc = S.el('g');
      S.el('circle', { cx: 265, cy: 114, r: 22, fill: C.orange }, wc);
      wcT = S.text(265, 114, String(c), { 'font-size': 16, fill: C.bg, 'font-weight': 700 }, wc);
      eq = S.text(W / 2, 40, `${a > 1 ? a : ''}x + ${plus} = ${c}`, { 'font-size': 22, 'font-weight': 700 });
    },
    steps: [
      { say: t('Une équation est une balance en équilibre : les deux côtés pèsent pareil. Chaque boîte cache le même nombre {x}.', { x: '<i>x</i>' }), run: (S) => S.wait(300) },
      {
        say: t('On enlève {b} {both} : la balance reste en équilibre.', { b: plus, both: b(t('des deux côtés')) }),
        async run(S) {
          await S.hide(wb, 500);
          S.say(wcT, c - plus);
          S.say(eq, `${a > 1 ? a : ''}x = ${c - plus}`);
          await S.wait(200);
        },
      },
      ...(a > 1 ? [{
        say: t('{a} boîtes pèsent {v}. On partage les deux côtés en {a} parts égales.', { a, v: c - plus }),
        async run(S) {
          await Promise.all(boxes.slice(1).map((g) => S.hide(g, 500)));
          S.say(wcT, x);
          S.say(eq, `x = ${c - plus} ÷ ${a}`);
          await S.wait(200);
        },
      }] : []),
      {
        say: t('Une boîte seule : {x} = {v}. On vérifie dans l\'équation de départ : {check}.', { x: '<i>x</i>', v: b(x), check: `${a > 1 ? `${a} × ` : ''}${x} + ${plus} = ${c}` }),
        async run(S) { S.say(eq, `x = ${x}`); eq.setAttribute('fill', C.green); await S.wait(200); },
      },
    ],
  };
});

// ---------- units of area: why the factor is 100 ----------

defineScene('area-units', ({ big = 'dm', small = 'cm' }) => {
  const X = 100; const Y = 16; const L = 160; const u = L / 10;
  let v; let hl; let row; let all; let lab;
  return {
    setup(S) {
      all = S.el('rect', { x: X, y: Y, width: L, height: L, fill: C.blue, opacity: 0 });
      row = S.el('rect', { x: X, y: Y, width: L, height: u, fill: C.yellow, opacity: 0 });
      v = Array.from({ length: 9 }, (_, i) => S.el('line', { x1: X + (i + 1) * u, x2: X + (i + 1) * u, y1: Y, y2: Y + L, stroke: C.ink, 'stroke-width': 1, opacity: 0 }));
      hl = Array.from({ length: 9 }, (_, i) => S.el('line', { y1: Y + (i + 1) * u, y2: Y + (i + 1) * u, x1: X, x2: X + L, stroke: C.ink, 'stroke-width': 1, opacity: 0 }));
      S.el('rect', { x: X, y: Y, width: L, height: L, fill: 'none', stroke: C.ink, 'stroke-width': 2 });
      S.text(X - 30, Y + L / 2, `1 ${big}`, { 'font-size': 14, fill: C.yellow });
      S.text(X + L / 2, Y + L + 16, `1 ${big}`, { 'font-size': 14, fill: C.yellow });
      lab = S.text(X + L + 50, Y + L / 2, '', { 'font-size': 17, 'font-weight': 700, fill: C.green, opacity: 0 });
    },
    steps: [
      { say: t('Un carré de 1 {big} de côté : son aire est 1 {big}².', { big }), run: (S) => S.to(all, { opacity: 0.35 }, 500) },
      {
        say: t('1 {big} = 10 {small}. On coupe {both} côtés en 10.', { big, small, both: b(t('les deux')) }),
        async run(S) { await S.each(v, (l) => S.show(l, 120), 30); await S.each(hl, (l) => S.show(l, 120), 30); },
      },
      {
        say: t('Une rangée contient 10 petits carrés de 1 {small}²…', { small }),
        async run(S) { await S.to(row, { opacity: 0.9 }, 400); S.say(lab, '10'); await S.show(lab, 200); },
      },
      {
        say: t('… et il y a 10 rangées : 10 × 10 = {n} petits carrés. 1 {big}² = {n} {small}² : le facteur est {n}, pas 10.', { big, small, n: b('100') }),
        async run(S) { await S.to(row, { height: L }, 900); S.say(lab, `100 ${small}²`); await S.wait(200); },
      },
    ],
  };
});

// ---------- a grid of 100: percentages and decimals ----------

defineScene('grid100', ({ cells: count = 25, n = null, d = null }) => {
  const X = 34; const Y = 16; const u = 17;
  let squares; let lab; let lab2;
  const dec = String(count / 100).replace('.', ',');
  return {
    setup(S) {
      squares = Array.from({ length: 100 }, (_, i) => S.el('rect', { x: X + Math.floor(i / 10) * u + 0.7, y: Y + (i % 10) * u + 0.7, width: u - 1.4, height: u - 1.4, fill: C.dim, opacity: 0.28, rx: 2 }));
      S.el('rect', { x: X, y: Y, width: 10 * u, height: 10 * u, fill: 'none', stroke: C.ink, 'stroke-width': 2 });
      lab = S.text(280, 70, '', { 'font-size': 24, 'font-weight': 700, fill: C.yellow, opacity: 0 });
      lab2 = S.text(280, 130, '', { 'font-size': 18, fill: C.green, opacity: 0 });
    },
    steps: [
      { say: t('Un tout, coupé en 100 petites cases. Une case, c\'est {u}, ou 0,01, ou 1 %.', { u: fr(1, 100) }), run: (S) => S.wait(300) },
      {
        say: n
          ? t('On colorie {f} du carré : {c} cases sur 100.', { f: fr(n, d), c: count })
          : t('On colorie {c} cases sur 100.', { c: count }),
        async run(S) {
          await S.show(lab, 100);
          for (let i = 0; i < count; i++) {
            squares[i].setAttribute('fill', C.blue);
            squares[i].setAttribute('opacity', 1);
            S.say(lab, i + 1);
            if ((i + 1) % (count > 40 ? 5 : 1) === 0) await S.wait(28);
          }
          S.say(lab, `${count}/100`);
        },
      },
      {
        say: n
          ? t('Trois écritures du même nombre : {f} = {dec} = {c} %.', { f: fr(n, d), dec, c: count })
          : t('Trois écritures du même nombre : {f} = {dec} = {c} %. « Pour cent » veut dire « sur 100 ».', { f: fr(count, 100), dec, c: count }),
        async run(S) { S.say(lab2, `= ${dec} = ${count} %`); await S.show(lab2); },
      },
    ],
  };
});

// ---------- collecting like terms ----------

defineScene('tiles', ({ a = 3, b: n1 = 2, c = 2, d: n2 = 1 }) => {
  // a x-tiles, n1 units, c x-tiles, n2 units, in that order; then grouped.
  const order = [...Array(a).fill('x'), ...Array(n1).fill('1'), ...Array(c).fill('x'), ...Array(n2).fill('1')];
  const wOf = (k) => (k === 'x' ? 30 : 16);
  const place = (list) => { let x = 0; return list.map((k) => { const p = x; x += wOf(k) + 4; return p; }); };
  const total = (list) => list.reduce((s, k) => s + wOf(k) + 4, 0);
  const start = place(order);
  const sorted = order.map((k, i) => ({ k, i })).sort((p, q) => (p.k === q.k ? p.i - q.i : p.k === 'x' ? -1 : 1));
  const endPos = place(sorted.map((s) => s.k));
  const end = [];
  sorted.forEach((s, j) => { end[s.i] = endPos[j] + (s.k === '1' ? 14 : 0); });
  const x0 = (W - total(order)) / 2;
  let tiles; let top; let res;
  return {
    setup(S) {
      top = S.text(W / 2, 34, `${a}x + ${n1} + ${c}x + ${n2}`, { 'font-size': 20, 'font-weight': 700 });
      tiles = order.map((k, i) => {
        const g = S.el('svg', { x: x0 + start[i], y: 86, width: wOf(k), height: 50, overflow: 'visible' });
        S.el('rect', { x: 0, y: k === 'x' ? 0 : 17, width: wOf(k), height: k === 'x' ? 50 : 16, fill: k === 'x' ? C.blue : C.yellow, rx: 4 }, g);
        S.text(wOf(k) / 2, 25, k, { 'font-size': k === 'x' ? 15 : 10, fill: C.bg, 'font-weight': 700, 'font-style': k === 'x' ? 'italic' : 'normal' }, g);
        return g;
      });
      res = S.text(W / 2, 186, `${a + c}x + ${n1 + n2}`, { 'font-size': 22, 'font-weight': 700, fill: C.green, opacity: 0 });
    },
    steps: [
      { say: t('Une grande tuile vaut {x} (un nombre qu\'on ne connaît pas), une petite vaut 1.', { x: '<i>x</i>' }), run: (S) => S.wait(300) },
      { say: t('On range ensemble ce qui se ressemble : les {x} avec les {x}, les nombres avec les nombres.', { x: '<i>x</i>' }), run: (S) => Promise.all(tiles.map((g, i) => S.to(g, { x: x0 + end[i] }, 900))) },
      { say: t('On compte : {n} tuiles {x} et {m} unités. On ne peut pas aller plus loin : un {x} n\'est pas un nombre connu.', { n: a + c, m: n1 + n2, x: '<i>x</i>' }), run: (S) => S.show(res) },
    ],
  };
});

// ---------- Pythagoras: the squares on the sides ----------

defineScene('pythagore', () => {
  const u = 17; const O = [150, 128];
  let sa; let sb; let sc; let la; let lb; let lc; let f;
  return {
    setup(S) {
      const A = [O[0] + 4 * u, O[1]]; const B = [O[0], O[1] - 3 * u];
      const grid = (g, n, origin, ex, ey, fill) => {
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) {
            const p = (di, dj) => `${origin[0] + (i + di) * ex[0] + (j + dj) * ey[0]},${origin[1] + (i + di) * ex[1] + (j + dj) * ey[1]}`;
            S.el('polygon', { points: `${p(0, 0)} ${p(1, 0)} ${p(1, 1)} ${p(0, 1)}`, fill, stroke: C.bg, 'stroke-width': 1 }, g);
          }
        }
      };
      sa = S.el('g', { opacity: 0 }); grid(sa, 4, O, [u, 0], [0, u], C.blue);
      sb = S.el('g', { opacity: 0 }); grid(sb, 3, [O[0] - 3 * u, O[1] - 3 * u], [u, 0], [0, u], C.yellow);
      sc = S.el('g', { opacity: 0 }); grid(sc, 5, B, [(4 * u) / 5, (3 * u) / 5], [(3 * u) / 5, (-4 * u) / 5], C.green);
      S.el('polygon', { points: `${O} ${A} ${B}`, fill: C.bg, stroke: C.ink, 'stroke-width': 2.5 });
      S.el('rect', { x: O[0], y: O[1] - 9, width: 9, height: 9, fill: 'none', stroke: C.ink, 'stroke-width': 1.2 });
      la = S.text(O[0] + 2 * u, O[1] + 2 * u, '16', { 'font-size': 18, 'font-weight': 700, fill: C.bg, opacity: 0 });
      lb = S.text(O[0] - 1.5 * u, O[1] - 1.5 * u, '9', { 'font-size': 18, 'font-weight': 700, fill: C.bg, opacity: 0 });
      lc = S.text(B[0] + 3.5 * u, B[1] - 0.5 * u, '25', { 'font-size': 18, 'font-weight': 700, fill: C.bg, opacity: 0 });
      S.text(O[0] + 2 * u, O[1] - 9, '4', { 'font-size': 12, fill: C.ink });
      S.text(O[0] + 9, O[1] - 1.5 * u, '3', { 'font-size': 12, fill: C.ink });
      f = S.text(72, 196, '3² + 4² = 5²', { 'font-size': 17, 'font-weight': 700, fill: C.green, opacity: 0 });
    },
    steps: [
      { say: t('Un triangle rectangle : deux côtés de 3 et de 4 forment l\'angle droit. Le troisième, en face, est l\'{h}.', { h: b(t('hypoténuse')) }), run: (S) => S.wait(300) },
      { say: t('On construit un carré sur chaque petit côté : 3² = 9 cases et 4² = 16 cases.'), run: async (S) => { await S.show(sb); await S.show(lb, 150); await S.show(sa); await S.show(la, 150); } },
      { say: t('Et un carré sur l\'hypoténuse. Il a 25 cases : son côté mesure 5.'), run: async (S) => { await S.show(sc, 700); await S.show(lc, 150); } },
      { say: t('9 + 16 = 25 : les deux petits carrés remplissent exactement le grand. C\'est le théorème de Pythagore : {f}.', { f: b('a² + b² = c²') }), run: (S) => S.show(f) },
    ],
  };
});

// ---------- which film for which question ----------

const small = (...xs) => xs.every((x) => Number.isInteger(x) && x > 0 && x <= 12);

// The film of one question, with its own numbers, or null.
export function animForItem(item) {
  if (!item) return null;
  // A Python program carries its own film (js/content/python/kit.js).
  if (item.anim && item.anim.id) return item.anim;
  if (item.type === 'steps' && typeof item.expr === 'string') {
    let m = /^(\d+)\/(\d+)([+-])(\d+)\/(\d+)$/.exec(item.expr);
    if (m) {
      const [a, den1, c, den2] = [m[1], m[2], m[4], m[5]].map(Number);
      const L = lcm(den1, den2);
      const sum = m[3] === '+' ? (a * L) / den1 + (c * L) / den2 : (a * L) / den1 - (c * L) / den2;
      if (L <= 24 && a < den1 && c < den2 && sum >= 0 && sum <= L) return { id: 'frac-add', a, b: den1, c, d: den2, sub: m[3] === '-' };
    }
    m = /^(\d+)\/(\d+)×(\d+)\/(\d+)$/.exec(item.expr);
    if (m) {
      const [a, den1, c, den2] = m.slice(1).map(Number);
      if (small(den1, den2) && a < den1 && c < den2 && den1 <= 8 && den2 <= 8) return { id: 'frac-mul', a, b: den1, c, d: den2 };
    }
    m = /^(\d+)÷\(?1\/(\d+)\)?$/.exec(item.expr);
    if (m && Number(m[1]) <= 4 && Number(m[2]) <= 6) return { id: 'frac-div', k: Number(m[1]), d: Number(m[2]) };
  }
  if (item.type === 'fact' && typeof item.fact === 'string') {
    let m = /^mul:(\d+)x(\d+)$/.exec(item.fact);
    if (m && small(Number(m[1]), Number(m[2]))) return { id: 'mul-array', a: Number(m[1]), b: Number(m[2]) };
    // A division of the tables is the same rectangle, read the other way.
    m = /^div:(\d+):(\d+)$/.exec(item.fact);
    if (m && small(Number(m[2]), Number(m[1]) / Number(m[2]))) return { id: 'mul-array', a: Number(m[2]), b: Number(m[1]) / Number(m[2]) };
    m = /^sq:(\d+)$/.exec(item.fact);
    if (m && Number(m[1]) >= 2 && Number(m[1]) <= 12) return { id: 'square', side: Number(m[1]) };
  }
  return null;
}
