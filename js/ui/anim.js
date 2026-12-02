// Animated explanations: a small stage (SVG) and a step player.
//
// A scene shows one idea as a short film in steps, each with a caption:
// a bar is cut, parts are coloured, pieces slide together. The same idea
// is shown in several ways where it helps (bar, disc, number line, area).
// Scenes are in js/ui/anim-scenes.js; a skill names its scene in
// intro.anim = {id, ...args}, and an item can give its own numbers
// (animForItem in anim-scenes.js).
//
//   defineScene('frac-parts', (args) => ({
//     setup(S) { … draw the first picture … },
//     steps: [{ say: 'caption (html)', async run(S) { await S.to(el, { opacity: 1 }); } }, …],
//   }));
//   const a = mountAnim({ id: 'frac-parts', n: 3, d: 4 });   // → {el, destroy} or null
//
// The player: plays the steps one after the other, with ◀ ▶ to move by
// step and ↻ to replay. Going to a step rebuilds the picture and replays
// the earlier steps instantly, so a step only says how to go forward.
// A scene may instead be {custom(env) → {el, destroy}} (the typing hands).

import { h } from './dom.js';
import { t } from '../i18n.js';

const NS = 'http://www.w3.org/2000/svg';
export const W = 360;
export const H = 220;

// The colours of the stage (dark, like a blackboard).
export const C = {
  bg: '#1b1d2e', ink: '#f1f3f5', dim: '#868e96', line: '#ced4da',
  blue: '#4dabf7', yellow: '#ffd43b', green: '#69db7c', red: '#ff8787', violet: '#b197fc', orange: '#ffa94d',
};

export const SCENES = {};
export const defineScene = (id, make) => { SCENES[id] = make; };
export const hasScene = (spec) => !!(spec && SCENES[spec.id]);

const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2);

// The stage a scene draws on. alive(): false once the player has moved on.
function makeStage(svg, alive) {
  const S = {
    svg, fast: false, alive,
    el(tag, attrs = {}, parent = svg) {
      const e = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
      parent.appendChild(e);
      return e;
    },
    text(x, y, str, attrs = {}, parent = svg) {
      const e = S.el('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: C.ink, 'font-size': 14, ...attrs }, parent);
      e.textContent = str;
      return e;
    },
    // A fraction drawn with its bar: {g, num, den, bar, set(n, d)}.
    frac(x, y, n, d, { size = 22, fill = C.ink, opacity = 1 } = {}) {
      const g = S.el('g', { opacity });
      const num = S.text(x, y - size * 0.62, String(n), { 'font-size': size, 'font-weight': 700, fill }, g);
      const den = S.text(x, y + size * 0.68, String(d), { 'font-size': size, 'font-weight': 700, fill }, g);
      const w = Math.max(String(n).length, String(d).length) * size * 0.62 + 6;
      const bar = S.el('line', { x1: x - w / 2, x2: x + w / 2, y1: y, y2: y, stroke: fill, 'stroke-width': 2.2, 'stroke-linecap': 'round' }, g);
      return { g, num, den, bar, set(a, b) { num.textContent = String(a); den.textContent = String(b); } };
    },
    // Tween numeric attributes to their new values. → Promise
    to(el, attrs, ms = 600) {
      const keys = Object.keys(attrs);
      const from = keys.map((k) => Number(el.getAttribute(k) ?? (k === 'opacity' ? 1 : 0)));
      const set = (p) => keys.forEach((k, i) => el.setAttribute(k, from[i] + (attrs[k] - from[i]) * p));
      if (S.fast || ms <= 0 || !alive()) { set(1); return Promise.resolve(); }
      return new Promise((resolve) => {
        const t0 = performance.now();
        const frame = (now) => {
          if (!alive()) { resolve(); return; }
          const p = Math.min(1, (now - t0) / ms);
          set(ease(p));
          if (p < 1) requestAnimationFrame(frame); else resolve();
        };
        requestAnimationFrame(frame);
      });
    },
    show: (el, ms = 400) => S.to(el, { opacity: 1 }, ms),
    hide: (el, ms = 400) => S.to(el, { opacity: 0 }, ms),
    wait(ms) {
      if (S.fast || !alive()) return Promise.resolve();
      return new Promise((resolve) => { setTimeout(resolve, ms); });
    },
    // One after the other, with a short pause between.
    async each(list, fn, gap = 120) {
      for (let i = 0; i < list.length; i++) {
        await fn(list[i], i);
        if (gap) await S.wait(gap);
      }
    },
    say(el, str) { el.textContent = String(str); },
  };
  return S;
}

const reducedMotion = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};

// spec: {id, ...args}. env: {profile, compact}. → {el, destroy} or null.
export function mountAnim(spec, env = {}) {
  if (!hasScene(spec)) return null;
  const scene = SCENES[spec.id](spec, env);
  if (!scene) return null;
  if (scene.custom) return scene.custom(env);
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${scene.w || W} ${scene.h || H}`);
  svg.setAttribute('class', 'anim-svg');
  svg.setAttribute('role', 'img');
  const cap = h('div.anim-cap', { 'aria-live': 'polite' });
  const dots = h('div.anim-dots', scene.steps.map(() => h('span.anim-dot')));
  const prev = h('button.anim-btn', { type: 'button', 'aria-label': t('Étape précédente'), onclick: () => { auto = false; go(Math.max(1, idx - 1), false); } }, '◀');
  const play = h('button.anim-btn.main', { type: 'button', 'aria-label': t('Lecture'), onclick: () => toggle() }, '▶');
  const next = h('button.anim-btn', { type: 'button', 'aria-label': t('Étape suivante'), onclick: () => { auto = false; go(Math.min(n, idx + 1), true); } }, '▶▏');
  const el = h('div.anim', { 'data-anim': spec.id }, h('div.anim-stage', svg), cap, h('div.anim-ctl', prev, play, next, dots));
  const n = scene.steps.length;
  let gen = 0;
  let idx = 0;
  let auto = !reducedMotion();
  let timer = null;
  let busy = false;

  const paint = () => {
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i < idx));
    play.textContent = auto && idx < n ? '⏸' : idx >= n ? '↻' : '▶';
    prev.disabled = idx <= 1;
    next.disabled = idx >= n;
  };
  // Shows step k (1..n): the picture after steps 1..k−1, then step k played.
  async function go(k, animate) {
    const my = ++gen;
    clearTimeout(timer);
    svg.replaceChildren();
    svg.style.background = C.bg;
    const S = makeStage(svg, () => my === gen);
    scene.setup(S);
    S.fast = true;
    for (let i = 0; i < k - 1; i++) await scene.steps[i].run(S);
    if (my !== gen) return;
    idx = k;
    cap.innerHTML = k ? scene.steps[k - 1].say : '';
    busy = true;
    paint();
    if (k) { S.fast = !animate; await scene.steps[k - 1].run(S); }
    if (my !== gen) return;
    busy = false;
    paint();
    // Time to read the caption before the next step.
    if (auto && k < n) timer = setTimeout(() => go(k + 1, true), 900 + cap.textContent.length * 35);
    else if (k >= n) { auto = false; paint(); }
  }
  function toggle() {
    if (idx >= n && !busy) { auto = true; go(1, true); return; }
    auto = !auto;
    if (auto) go(Math.min(n, idx + (busy ? 0 : 1)), true); else { clearTimeout(timer); paint(); }
  }
  // Starts when it comes on screen (an intro card may be below the fold).
  let started = false;
  const start = () => { if (!started) { started = true; go(1, auto); } };
  let io = null;
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { start(); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(el);
  } else setTimeout(start, 300);
  return {
    el,
    destroy() { gen += 1; clearTimeout(timer); io?.disconnect(); },
    // For automated checks: every step, without animation. → number of steps
    async runAll() { auto = false; started = true; for (let k = 1; k <= n; k++) await go(k, false); return n; },
  };
}
