// The typing course (« Clavier »): learn to type with ten fingers, in the
// spirit of Klavaro. One or two new keys per lesson, an animation of the
// hands showing which finger goes where, then a drill typed in strict mode
// (a wrong key counts as an error and must be typed again). A lesson is
// passed at 95 % of right keys; stars come with speed.
//
// Progress: profile.typing = {layout, best: {lessonId: {stars, wpm, accuracy}}}.

import { h, html, play, add } from '../dom.js';
import { topBar, bottomNav, starRow } from './common.js';
import { t, LANG } from '../../i18n.js';
import { LAYOUTS, FINGER_NAMES, strokesOf, thumbFor, defaultLayout, HOME } from '../../typing/layouts.js';
import { LESSONS, lessonText, scoreOf, starsOf, charsOf } from '../../typing/lessons.js';
import { typingKeyboard } from '../typing-keyboard.js';

export function typingState(p) {
  p.typing ||= {};
  p.typing.layout ||= defaultLayout(LANG);
  p.typing.best ||= {};
  return p.typing;
}

// A lesson is open when the one before it is passed.
export const lessonOpen = (st, i) => i === 0 || (st.best[LESSONS[i - 1].id]?.stars || 0) >= 1;

export function typingScreen(root, args, app) {
  const p = app.profile;
  const st = typingState(p);
  let cleanup = null;
  const main = h('main.page.typing-page');
  root.append(topBar(app), main, bottomNav(app, 'typing'));
  const swap = (fn) => { cleanup?.(); cleanup = null; main.innerHTML = ''; cleanup = fn() || null; window.scrollTo(0, 0); };

  // ---------- the list of lessons ----------
  function menu() {
    swap(() => {
      add(main,
        h('h1', t('⌨️ Apprendre à taper au clavier')),
        h('p.muted', t('Avec dix doigts, sans regarder le clavier. Chaque leçon ajoute une ou deux touches. Il faut un vrai clavier (ordinateur ou tablette avec clavier).')),
        h('section', h('h2', t('Mon clavier')),
          h('div.chip-row.wrap', Object.entries(LAYOUTS).map(([id, L]) => h(`button.chip${st.layout === id ? '.selected' : ''}`, {
            type: 'button', onclick: () => { st.layout = id; app.save(); menu(); },
          }, h('b', t(L.label)))))),
        h('button.btn.secondary.wide', { onclick: () => posture() }, t('🖐 Comment placer ses mains')),
        h('div.tk-lessons', LESSONS.map((L, i) => {
          const best = st.best[L.id];
          const open = lessonOpen(st, i);
          const keys = charsOf(st.layout, L.keys).join(' ') || (L.capitals ? t('Maj') : '');
          return h(`button.tk-lesson${open ? '' : '.locked'}${best?.stars ? '.done' : ''}`, {
            type: 'button', disabled: !open, onclick: () => intro(i),
          }, h('span.tk-num', String(i + 1)), h('span.tk-title', t(L.title)), keys ? h('span.tk-keys', keys) : null,
          best ? h('span.tk-best', starRow(best.stars), h('small', t('{w} mots/min', { w: Math.round(best.wpm) }))) : open ? null : h('span.tk-lock', '🔒'));
        })));
    });
  }

  // ---------- posture: the hands come down onto the home row ----------
  function posture() {
    swap(() => {
      const kb = typingKeyboard(st.layout);
      const steps = [
        t('Assieds-toi bien droit, les pieds à plat, l\'écran devant toi. Les poignets ne reposent pas sur la table.'),
        t('Cherche avec les index les deux touches à <b>petite bosse</b> : <b>F</b> et <b>J</b>. Ce sont tes repères, même sans regarder.'),
        t('Pose les autres doigts à côté, sur la <b>rangée de repos</b> : la main gauche sur A S D F, la main droite sur J K L et la touche suivante.'),
        t('Les pouces se posent sur la <b>barre d\'espace</b>.'),
        t('Chaque doigt a ses touches (même couleur). Après chaque touche, il <b>revient</b> sur sa touche de repos.'),
      ];
      const text = h('div.tk-step');
      let k = 0;
      const show = () => {
        text.innerHTML = `<b>${k + 1}/${steps.length}</b> · ${steps[k]}`;
        if (k === 0) kb.show([]);
        if (k === 1) { kb.dropHands(); kb.show([{ code: 'KeyF', finger: 'LI' }, { code: 'KeyJ', finger: 'RI' }]); }
        if (k === 2) kb.show(['LP', 'LR', 'LM', 'LI', 'RI', 'RM', 'RR', 'RP'].map((f) => ({ code: HOME[f], finger: f })));
        if (k === 3) kb.show([{ code: 'Space', finger: 'LT', thumb: 'LT' }, { code: 'Space', finger: 'RT', thumb: 'RT' }]);
        if (k === 4) demoLoop();
      };
      // Each finger, in turn, goes to one of its keys and comes back.
      let timer = null;
      const demoLoop = () => {
        const seq = [['KeyE', 'LM'], ['KeyR', 'LI'], ['KeyV', 'LI'], ['KeyI', 'RM'], ['KeyU', 'RI'], ['KeyN', 'RI'], ['KeyQ', 'LP'], ['KeyP', 'RP'], ['KeyW', 'LR'], ['KeyO', 'RR']];
        let i = 0;
        const step = () => {
          if (k !== 4) return;
          if (i % 2 === 0) kb.show([{ code: seq[(i / 2) % seq.length][0], finger: seq[(i / 2) % seq.length][1] }]);
          else kb.rest();
          i += 1;
          timer = setTimeout(step, i % 2 ? 900 : 500);
        };
        step();
      };
      const prev = h('button.btn.ghost', { onclick: () => { if (k > 0) { k -= 1; clearTimeout(timer); show(); } } }, t('← Retour'));
      const next = h('button.btn.primary', { onclick: () => { if (k < steps.length - 1) { k += 1; clearTimeout(timer); show(); } else menu(); } }, t('Suivant →'));
      add(main, h('h1', t('🖐 Placer ses mains')), h('div.tk-board', kb.el), text, h('div.row', prev, next));
      kb.dropHands();
      show();
      return () => { clearTimeout(timer); kb.destroy(); };
    });
  }

  // ---------- a lesson: the new keys shown by the hands ----------
  function intro(i) {
    const L = LESSONS[i];
    swap(() => {
      const kb = typingKeyboard(st.layout);
      const fresh = L.keys.filter((c) => c !== 'Space');
      const names = fresh.map((code) => {
        const key = kb.keyOf(code);
        const ch = key.special ? '⇧' : key.normal;
        return h('li', h('kbd', ch.toUpperCase() === ch ? ch : ch.toUpperCase()), ' ', t('avec {f}', { f: t(FINGER_NAMES[key.finger]) }));
      });
      let timer = null;
      let n = 0;
      const loop = () => {
        if (!fresh.length) return;
        if (n % 2 === 0) { const key = kb.keyOf(fresh[(n / 2) % fresh.length]); kb.show([{ code: key.code, finger: key.finger }]); } else kb.rest();
        n += 1;
        timer = setTimeout(loop, n % 2 ? 1000 : 600);
      };
      add(main,
        h('button.btn.ghost.small', { onclick: () => menu() }, t('← Les leçons')),
        h('h1', `${i + 1}. ${t(L.title)}`),
        fresh.length ? h('ul.tk-new', names) : L.capitals ? null : h('p', t('Pas de nouvelle touche : on révise, puis on tape des mots.')),
        L.capitals ? h('p', html(t('Pour une majuscule, garde <b>Maj</b> enfoncée avec l\'auriculaire de <b>l\'autre main</b>, puis tape la lettre.'))) : null,
        L.keys.includes('Space') ? h('p', html(t('Entre deux groupes, tape un espace avec le pouce.'))) : null,
        h('div.tk-board', kb.el),
        h('button.btn.primary.wide', { onclick: () => run(i) }, t('▶ Commencer')));
      kb.dropHands();
      timer = setTimeout(loop, 900);
      return () => { clearTimeout(timer); kb.destroy(); };
    });
  }

  // ---------- typing the drill ----------
  function run(i) {
    const L = LESSONS[i];
    swap(() => {
      const kb = typingKeyboard(st.layout);
      const lines = lessonText(i, st.layout, LANG, Date.now() % 100000 + i);
      const text = lines.join('\n');
      let pos = 0;
      let errors = 0;
      let wrongHere = false;
      let t0 = null;
      let prevFinger = null;
      const lineEls = lines.map((line) => h('div.tk-line', [...line].map((c) => h('span.tk-ch', c === ' ' ? ' ' : c))));
      const chars = lineEls.flatMap((le, k) => [...le.children, ...(k < lines.length - 1 ? [null] : [])]);
      const textBox = h('div.tk-text', lineEls);
      const stats = h('div.tk-stats');
      const sink = h('textarea.tk-sink', { autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': t('Zone de frappe') });
      const hint = h('p.hint-small.tk-hint', t('Tape le texte. Regarde l\'écran, pas tes doigts !'));
      main.append(
        h('div.tk-run-head', h('button.btn.ghost.small', { onclick: () => menu() }, t('← Les leçons')), h('b', `${i + 1}. ${t(L.title)}`), stats),
        textBox, hint, h('div.tk-board', kb.el), sink);

      // The newline between lines is typed as a space.
      const target = (k) => (text[k] === '\n' ? ' ' : text[k]);
      const paint = () => {
        chars.forEach((c, k) => { if (c) c.className = `tk-ch${k < pos ? ' ok' : ''}${k === pos ? (wrongHere ? ' cur bad' : ' cur') : ''}`; });
        const cur = chars[pos] || chars[pos + 1];
        cur?.scrollIntoView?.({ block: 'nearest' });
        const want = target(pos);
        if (want == null) { kb.rest(); return; }
        const strokes = strokesOf(st.layout, want) || [];
        kb.show(strokes.map((s) => (s.finger === 'T' ? { ...s, thumb: thumbFor(prevFinger) } : s)));
        const fingerNames = strokes.map((s) => t(FINGER_NAMES[s.finger === 'T' ? thumbFor(prevFinger) : s.finger]));
        hint.textContent = want === ' ' ? t('Espace, avec {f}.', { f: fingerNames[0] }) : t('« {c} » avec {f}.', { c: want, f: fingerNames.join(' + ') });
        const secs = t0 ? (performance.now() - t0) / 1000 : 0;
        const sc = scoreOf({ chars: pos, errors, seconds: secs });
        // The speed means something after a few words only.
        stats.textContent = pos >= 10 ? t('{a} % · {w} mots/min', { a: Math.round(sc.accuracy * 100), w: Math.round(sc.wpm) }) : '';
      };
      const type = (c) => {
        if (pos >= text.length) return;
        if (t0 == null) t0 = performance.now();
        const want = target(pos);
        if (c === want || (want === ' ' && c === '\n')) {
          const s = strokesOf(st.layout, want);
          prevFinger = s?.[0]?.finger === 'T' ? prevFinger : s?.[0]?.finger;
          pos += 1;
          wrongHere = false;
          if (pos >= text.length) { paint(); finish(); return; }
        } else {
          errors += 1;
          wrongHere = true;
          play('bad');
          const s = strokesOf(st.layout, c);
          if (s) kb.flash(s[0].code, 'bad');
        }
        paint();
      };
      sink.addEventListener('input', () => {
        const v = sink.value;
        sink.value = '';
        for (const c of v) type(c);
      });
      sink.addEventListener('keydown', (e) => { if (e.key === 'Escape') menu(); });
      // Typing while the field has lost the focus.
      const onKey = (e) => {
        if (document.activeElement === sink) return;
        if (e.key === 'Escape') { menu(); return; }
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); type(e.key); }
        sink.focus({ preventScroll: true });
      };
      document.addEventListener('keydown', onKey);
      const refocus = () => sink.focus({ preventScroll: true });
      main.addEventListener('click', refocus);
      const clock = setInterval(paint, 1000);
      const finish = () => {
        clearInterval(clock);
        const seconds = (performance.now() - t0) / 1000;
        const sc = scoreOf({ chars: text.length, errors, seconds });
        const stars = starsOf(sc);
        const old = st.best[L.id];
        if (!old || stars > old.stars || (stars === old.stars && sc.wpm > old.wpm)) st.best[L.id] = { stars, wpm: sc.wpm, accuracy: sc.accuracy, at: Date.now() };
        app.save();
        play(stars ? 'done' : 'tap');
        setTimeout(() => result(i, sc, stars), 300);
      };
      kb.dropHands();
      paint();
      refocus();
      return () => { clearInterval(clock); document.removeEventListener('keydown', onKey); kb.destroy(); };
    });
  }

  // ---------- results ----------
  function result(i, sc, stars) {
    swap(() => {
      const next = i + 1 < LESSONS.length && lessonOpen(st, i + 1) ? i + 1 : null;
      add(main,
        h('div.done',
          h('h1', stars ? t('Leçon réussie !') : t('Encore un essai')),
          starRow(stars),
          h('div.done-stats',
            h('div.tile.acc', h('small', t('Justesse')), h('b', `${Math.round(sc.accuracy * 100)} %`)),
            h('div.tile.time', h('small', t('Vitesse')), h('b', t('{w} mots/min', { w: Math.round(sc.wpm) })))),
          h('p.muted', stars
            ? (stars < 3 ? t('Pour plus d\'étoiles : 15 mots/min pour ★★, 25 mots/min pour ★★★. La justesse d\'abord, la vitesse vient toute seule.') : t('Excellent ! Tu tapes vite et juste.'))
            : t('Il faut au moins 95 % de touches justes pour passer à la suite. Va moins vite, et ne regarde pas tes doigts.'))),
        h('div.row.wrap',
          h('button.btn.secondary', { onclick: () => run(i) }, t('↻ Recommencer')),
          next != null ? h('button.btn.primary', { onclick: () => intro(next) }, t('Leçon suivante →')) : null,
          h('button.btn.ghost', { onclick: () => menu() }, t('Les leçons'))));
    });
  }

  if (args?.lesson != null) intro(args.lesson); else menu();
  return () => cleanup?.();
}
