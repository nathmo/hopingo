// The typing course in a lesson: one line to type (item type « typing »,
// from js/typing/items.js), and the film of an intro card (scene
// « typing »): the keyboard, with the hands showing which finger takes
// each new key.
//
// Strict mode: a wrong key counts as an error and must be typed again. The
// line is right at 95 % of right keys.

import { h, html, play } from './dom.js';
import { t } from '../i18n.js';
import { FINGER_NAMES, strokesOf, thumbFor, HOME } from '../typing/layouts.js';
import { LESSONS, scoreOf } from '../typing/lessons.js';
import { layoutOf } from '../typing/items.js';
import { typingKeyboard } from './typing-keyboard.js';
import { defineScene } from './anim.js';

// Shown as 95 %, accepted from 94 %: one slip more is forgiven.
export const PASS = 0.94;

export function mountTyping(item, ctx, body) {
  const kb = typingKeyboard(item.layout);
  const text = item.text;
  let pos = 0;
  let errors = 0;
  let wrongHere = false;
  let t0 = null;
  let done = false;
  let prevFinger = null;
  const chars = [...text].map((c) => h('span.tk-ch', c === ' ' ? ' ' : c));
  const hint = h('p.hint-small.tk-hint');
  const sink = h('textarea.tk-sink', { autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': t('Zone de frappe') });
  const board = h('div.tk-board', kb.el);
  body.append(h('div.tk-text', h('div.tk-line', chars)), hint, board, sink);

  const fingerName = (s) => t(FINGER_NAMES[s.finger === 'T' ? thumbFor(prevFinger) : s.finger]);
  const paint = () => {
    chars.forEach((c, k) => { c.className = `tk-ch${k < pos ? ' ok' : ''}${k === pos ? (wrongHere ? ' cur bad' : ' cur') : ''}`; });
    const want = text[pos];
    if (want == null) { kb.rest(); return; }
    const strokes = strokesOf(item.layout, want) || [];
    kb.show(strokes.map((s) => (s.finger === 'T' ? { ...s, thumb: thumbFor(prevFinger) } : s)));
    hint.textContent = want === ' ' ? t('Espace, avec {f}.', { f: fingerName(strokes[0]) }) : t('« {c} » avec {f}.', { c: want, f: strokes.map(fingerName).join(' + ') });
  };
  const finish = () => {
    done = true;
    const seconds = (performance.now() - t0) / 1000;
    const sc = scoreOf({ chars: text.length, errors, seconds });
    const stats = t('{a} % de touches justes · {w} mots/min', { a: Math.round(sc.accuracy * 100), w: Math.round(sc.wpm) });
    kb.rest();
    if (sc.accuracy >= PASS) { ctx.complete({ correct: true }); return; }
    ctx.complete({
      correct: false, rules: [],
      explainHtml: `<p>${stats}</p><p>${t('Il faut au moins 95 % de touches justes. Va moins vite, garde les yeux sur l\'écran, et laisse chaque doigt revenir sur sa touche de repos.')}</p>`,
    });
  };
  const type = (c) => {
    if (done || pos >= text.length) return;
    if (t0 == null) t0 = performance.now();
    if (c === text[pos]) {
      const s = strokesOf(item.layout, c);
      if (s?.[0] && s[0].finger !== 'T') prevFinger = s[0].finger;
      pos += 1;
      wrongHere = false;
      play('tap');
      paint();
      if (pos >= text.length) finish();
      return;
    }
    errors += 1;
    wrongHere = true;
    play('bad');
    const s = strokesOf(item.layout, c);
    if (s) kb.flash(s[0].code, 'bad');
    paint();
  };
  sink.addEventListener('input', () => {
    const v = sink.value;
    sink.value = '';
    for (const c of v) type(c === '\n' ? ' ' : c);
  });
  const refocus = () => { if (!done) sink.focus({ preventScroll: true }); };
  body.addEventListener('click', refocus);
  kb.dropHands();
  paint();
  setTimeout(refocus, 50);
  return {
    ownFlow: true,
    // Keys typed while the field has lost the focus.
    onKey(e) {
      if (done) return;
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); type(e.key); }
      refocus();
    },
    idleHint() {
      hint.innerHTML = `<b>${t('💡 Un coup de pouce :')}</b> ${t('Tape la touche qui clignote sur le clavier, avec le doigt coloré. Il faut un vrai clavier.')}`;
      refocus();
      return true;
    },
  };
}

// The film of a typing lesson: the hands come down, then each new key in
// turn: the finger goes to it and comes back.
defineScene('typing', ({ lesson = 0 }, env0) => ({
  custom(env = env0) {
    const layout = layoutOf(env?.profile);
    const L = LESSONS[lesson];
    const kb = typingKeyboard(layout);
    const fresh = L.keys.filter((c) => c !== 'Space');
    const list = h('ul.tk-new', fresh.map((code) => {
      const key = kb.keyOf(code);
      const ch = key.special ? '⇧' : key.normal;
      return h('li', h('kbd', ch.toUpperCase()), ' ', t('avec {f}', { f: t(FINGER_NAMES[key.finger]) }));
    }));
    const cap = h('div.anim-cap');
    cap.innerHTML = fresh.length
      ? t('Les index sur les deux touches à petite bosse (F et J), les autres doigts à côté, les pouces sur la barre d\'espace.')
      : t('La rangée de repos : chaque doigt revient toujours sur sa touche.');
    let timer = null;
    let n = 0;
    const homeAll = ['LP', 'LR', 'LM', 'LI', 'RI', 'RM', 'RR', 'RP'].map((f) => ({ code: HOME[f], finger: f }));
    const loop = () => {
      if (!fresh.length) { if (n % 2 === 0) kb.show(homeAll); else kb.rest(); } else if (n % 2 === 0) {
        const key = kb.keyOf(fresh[(n / 2) % fresh.length]);
        // Shift is shown with a letter of the other hand.
        kb.show(key.code === 'ShiftLeft' ? [{ code: 'ShiftLeft', finger: 'LP' }, { code: 'KeyJ', finger: 'RI' }]
          : key.code === 'ShiftRight' ? [{ code: 'ShiftRight', finger: 'RP' }, { code: 'KeyF', finger: 'LI' }]
            : [{ code: key.code, finger: key.finger }]);
      } else kb.rest();
      n += 1;
      timer = setTimeout(loop, n % 2 ? 1000 : 600);
    };
    kb.dropHands();
    timer = setTimeout(loop, 900);
    return {
      el: h('div.anim.anim-typing', fresh.length ? list : null, h('div.tk-board', kb.el), cap),
      destroy() { clearTimeout(timer); kb.destroy(); },
      runAll: async () => 1,
    };
  },
}));

export { html };
