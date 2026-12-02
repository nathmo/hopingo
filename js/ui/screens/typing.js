// « Mon clavier »: the keyboard layout of the typing course and how to
// place the hands. The lessons themselves are on the map (unit « Clavier »,
// js/typing/skills.js), played like any other lesson.

import { h, add } from '../dom.js';
import { topBar, bottomNav } from './common.js';
import { t, LANG } from '../../i18n.js';
import { LAYOUTS, defaultLayout, HOME } from '../../typing/layouts.js';
import { typingKeyboard } from '../typing-keyboard.js';

export function typingState(p) {
  p.typing ||= {};
  if (!LAYOUTS[p.typing.layout]) p.typing.layout = defaultLayout(LANG);
  return p.typing;
}

export function typingScreen(root, _args, app) {
  const p = app.profile;
  const st = typingState(p);
  let kb = null;
  let timer = null;
  const main = h('main.page.typing-page');
  root.append(topBar(app), main, bottomNav(app, 'home'));

  const steps = [
    t('Assieds-toi bien droit, les pieds à plat, l\'écran devant toi. Les poignets ne reposent pas sur la table.'),
    t('Cherche avec les index les deux touches à <b>petite bosse</b> : <b>F</b> et <b>J</b>. Ce sont tes repères, même sans regarder.'),
    t('Pose les autres doigts à côté, sur la <b>rangée de repos</b> : la main gauche sur A S D F, la main droite sur J K L et la touche suivante.'),
    t('Les pouces se posent sur la <b>barre d\'espace</b>.'),
    t('Chaque doigt a ses touches (même couleur). Après chaque touche, il <b>revient</b> sur sa touche de repos.'),
  ];
  let k = 0;

  const draw = () => {
    clearTimeout(timer);
    kb?.destroy();
    main.innerHTML = '';
    kb = typingKeyboard(st.layout);
    const text = h('div.tk-step');
    const show = () => {
      clearTimeout(timer);
      text.innerHTML = `<b>${k + 1}/${steps.length}</b> · ${steps[k]}`;
      if (k === 0) kb.show([]);
      if (k === 1) { kb.dropHands(); kb.show([{ code: 'KeyF', finger: 'LI' }, { code: 'KeyJ', finger: 'RI' }]); }
      if (k === 2) kb.show(['LP', 'LR', 'LM', 'LI', 'RI', 'RM', 'RR', 'RP'].map((f) => ({ code: HOME[f], finger: f })));
      if (k === 3) kb.show([{ code: 'Space', finger: 'T', thumb: 'LT' }, { code: 'Space', finger: 'T', thumb: 'RT' }]);
      if (k === 4) demo();
    };
    // Each finger, in turn, goes to one of its keys and comes back.
    const demo = () => {
      const seq = [['KeyE', 'LM'], ['KeyR', 'LI'], ['KeyV', 'LI'], ['KeyI', 'RM'], ['KeyU', 'RI'], ['KeyN', 'RI'], ['KeyQ', 'LP'], ['KeyP', 'RP'], ['KeyW', 'LR'], ['KeyO', 'RR']];
      let i = 0;
      const step = () => {
        if (k !== 4) return;
        if (i % 2 === 0) kb.show([{ code: seq[(i / 2) % seq.length][0], finger: seq[(i / 2) % seq.length][1] }]); else kb.rest();
        i += 1;
        timer = setTimeout(step, i % 2 ? 900 : 500);
      };
      step();
    };
    add(main,
      h('button.btn.ghost.small', { onclick: () => app.go('home') }, t('← Retour au chemin')),
      h('h1', t('⌨️ Mon clavier')),
      h('p.muted', t('Choisis le clavier que tu as devant toi : les leçons « Clavier » du chemin s\'y adaptent.')),
      h('div.chip-row.wrap', Object.entries(LAYOUTS).map(([id, L]) => h(`button.chip${st.layout === id ? '.selected' : ''}`, {
        type: 'button', onclick: () => { st.layout = id; app.save(); draw(); },
      }, h('b', t(L.label))))),
      h('h2', t('🖐 Placer ses mains')),
      h('div.tk-board', kb.el), text,
      h('div.row',
        h('button.btn.ghost', { onclick: () => { if (k > 0) { k -= 1; show(); } } }, t('← Retour')),
        h('button.btn.primary', { onclick: () => { if (k < steps.length - 1) { k += 1; show(); } else app.go('home'); } }, t('Suivant →'))));
    kb.dropHands();
    show();
  };
  draw();
  return () => { clearTimeout(timer); kb?.destroy(); };
}
