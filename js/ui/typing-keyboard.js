// The keyboard of the typing course, drawn in SVG, with two hands over it.
// Each finger is a thick rounded line from its knuckle (on the palm) to its
// tip; the tips rest on the home row (a s d f / j k l ;, the thumbs on the
// space bar) and glide to the key to press, then come back.
//
//   const kb = typingKeyboard('ch-fr');
//   kb.el                        the element to insert
//   kb.show(strokes)             light the keys of [{code, finger}] and move those fingers there
//   kb.rest()                    every finger back home
//   kb.flash(code, kind)         a key flashes ('bad' for a wrong key)
//   kb.dropHands()               the hands come down onto the home row
//   kb.destroy()                 stop the animation

import { keysOf, HOME, FINGERS } from '../typing/layouts.js';

const U = 44; // one key, in px of the drawing
const W = 15 * U;
const H = 7.9 * U;
const SVGNS = 'http://www.w3.org/2000/svg';
const WIDTH = { LP: 0.4, LR: 0.47, LM: 0.5, LI: 0.5, LT: 0.56, RT: 0.56, RI: 0.5, RM: 0.5, RR: 0.47, RP: 0.4 };
// Knuckle: from the home key, sideways towards the hand's centre, down.
const KNUCKLE = { LP: [0.35, 3.05], LR: [0.15, 2.95], LM: [0, 2.9], LI: [-0.15, 3] };

const el = (tag, attrs = {}) => {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

export function typingKeyboard(layoutId, { hands = true } = {}) {
  const keys = keysOf(layoutId);
  const byCode = Object.fromEntries(keys.map((k) => [k.code, k]));
  const center = (code) => {
    const k = byCode[code];
    return { x: (k.x + k.w / 2) * U, y: (k.y + 0.5) * U };
  };
  const svg = el('svg', { viewBox: `0 0 ${W} ${hands ? H : 5 * U + 4}`, class: 'tk-svg', role: 'img' });

  // ---------- keys ----------
  const keyEls = {};
  for (const k of keys) {
    const g = el('g', { class: `tk-key f-${k.finger}${k.special ? ' special' : ''}`, 'data-code': k.code });
    g.append(el('rect', { x: k.x * U + 2, y: k.y * U + 2, width: k.w * U - 4, height: U - 4, rx: 7 }));
    if (k.shift && !k.special && k.shift !== k.normal.toUpperCase()) {
      const s = el('text', { x: k.x * U + 9, y: k.y * U + 16, class: 'tk-shift' });
      s.textContent = k.shift;
      g.append(s);
    }
    const label = el('text', { x: (k.x + k.w / 2) * U, y: (k.y + 0.5) * U + 6, class: 'tk-label', 'text-anchor': 'middle' });
    // Letters are drawn as capitals, like on a real keyboard.
    label.textContent = !k.special && k.shift === k.normal.toUpperCase() && k.shift !== k.normal ? k.shift : k.normal;
    g.append(label);
    // The bumps of F and J: the fingers find the home row without looking.
    if (k.code === 'KeyF' || k.code === 'KeyJ') g.append(el('rect', { x: (k.x + 0.5) * U - 7, y: (k.y + 1) * U - 11, width: 14, height: 3, rx: 1.5, class: 'tk-bump' }));
    svg.append(g);
    keyEls[k.code] = g;
  }

  // ---------- hands ----------
  const fingers = {};
  let kickFn = null;
  let raf = null;
  let alive = true;
  if (hands) {
    const handsG = el('g', { class: 'tk-hands' });
    const fj = { f: center('KeyF'), j: center('KeyJ') };
    handsG.append(el('ellipse', { cx: fj.f.x - 1.35 * U, cy: 6.75 * U, rx: 2.35 * U, ry: 1.15 * U, class: 'tk-palm' }));
    handsG.append(el('ellipse', { cx: fj.j.x + 1.35 * U, cy: 6.75 * U, rx: 2.35 * U, ry: 1.15 * U, class: 'tk-palm' }));
    for (const f of FINGERS) {
      let home;
      let knuckle;
      if (f === 'LT' || f === 'RT') {
        const left = f === 'LT';
        home = { x: left ? fj.f.x + 0.95 * U : fj.j.x - 0.95 * U, y: 4.5 * U };
        knuckle = { x: left ? fj.f.x + 0.25 * U : fj.j.x - 0.25 * U, y: 6.1 * U };
      } else {
        home = center(HOME[f]);
        const [dx, dy] = KNUCKLE[f] || KNUCKLE[`L${f[1]}`];
        const side = f.startsWith('L') ? 1 : -1;
        knuckle = { x: home.x + side * dx * U, y: home.y + dy * U };
      }
      const g = el('g', { class: `tk-finger f-${f}`, 'data-finger': f });
      const line = el('line', { x1: knuckle.x, y1: knuckle.y, x2: home.x, y2: home.y, 'stroke-width': WIDTH[f] * U, 'stroke-linecap': 'round' });
      const nail = el('circle', { cx: home.x, cy: home.y, r: WIDTH[f] * U * 0.28, class: 'tk-nail' });
      g.append(line, nail);
      handsG.append(g);
      fingers[f] = { g, line, nail, home, knuckle, tip: { ...home }, to: { ...home } };
    }
    svg.append(handsG);
    const tick = () => {
      if (!alive) return;
      let moving = false;
      for (const F of Object.values(fingers)) {
        const dx = F.to.x - F.tip.x;
        const dy = F.to.y - F.tip.y;
        if (Math.abs(dx) + Math.abs(dy) > 0.3) {
          moving = true;
          F.tip.x += dx * 0.22;
          F.tip.y += dy * 0.22;
        } else { F.tip.x = F.to.x; F.tip.y = F.to.y; }
        F.line.setAttribute('x2', F.tip.x);
        F.line.setAttribute('y2', F.tip.y);
        F.nail.setAttribute('cx', F.tip.x);
        F.nail.setAttribute('cy', F.tip.y);
      }
      raf = moving ? requestAnimationFrame(tick) : null;
    };
    kickFn = () => { if (!raf && alive) raf = requestAnimationFrame(tick); };
  }
  const kick = () => kickFn?.();

  const fingerFor = (stroke) => (stroke.finger === 'T' ? (stroke.thumb || 'RT') : stroke.finger);

  const api = {
    el: svg,
    show(strokes) {
      svg.querySelectorAll('.tk-key.next, .tk-finger.active').forEach((x) => x.classList.remove('next', 'active'));
      for (const F of FINGERS) if (fingers[F]) fingers[F].to = { ...fingers[F].home };
      for (const s of strokes || []) {
        keyEls[s.code]?.classList.add('next');
        const f = fingerFor(s);
        const F = fingers[f];
        if (!F) continue;
        F.g.classList.add('active');
        // The thumb stays near its side of the space bar.
        F.to = s.code === 'Space' ? { ...F.home, y: F.home.y + 0.05 * U } : center(s.code);
      }
      kick();
    },
    rest() { api.show([]); },
    flash(code, kind = 'bad') {
      const g = keyEls[code];
      if (!g) return;
      g.classList.remove(kind);
      void g.getBBox?.();
      g.classList.add(kind);
      setTimeout(() => g.classList.remove(kind), 350);
    },
    // The hands come down from above onto the home row.
    dropHands() {
      for (const F of FINGERS) {
        const X = fingers[F];
        if (!X) continue;
        X.tip = { x: X.home.x, y: X.home.y - 1.6 * U };
        X.to = { ...X.home };
      }
      kick();
    },
    keyOf: (code) => byCode[code],
    destroy() { alive = false; if (raf) cancelAnimationFrame(raf); },
  };
  return api;
}

