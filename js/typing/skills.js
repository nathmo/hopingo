// The typing course on the map: one skill per lesson of js/typing/lessons.js,
// in a chain. They are optional: « Continuer », the placement test and the
// reviews never bring them (a phone has no keyboard); the student opens
// them from the map. Texts are French, translated by localize().

import { LESSONS } from './lessons.js';

export const TYPING_UNIT = { id: 'clavier', title: 'Clavier : taper à dix doigts', color: '#495057', ready: true, optional: true };

export const typingSkillId = (lessonId) => `kb-${lessonId}`;

const ruleOf = (L) => {
  if (L.sentences) return 'Des phrases entières, avec majuscules et points. Garde les yeux sur l\'écran : tes doigts connaissent le chemin.';
  if (L.capitals) return 'Pour une majuscule, garde <b>Maj</b> enfoncée avec l\'auriculaire de <b>l\'autre main</b>, puis tape la lettre.';
  if (L.digits) return 'Les chiffres sont sur la rangée du haut : le doigt monte tout droit depuis sa touche de repos, puis <b>revient</b>.';
  if (L.review) return 'Pas de nouvelle touche : on mélange tout ce que tu connais. La justesse d\'abord, la vitesse vient toute seule.';
  return 'Chaque doigt part de sa touche de repos (A S D F et J K L), tape sa touche, puis <b>revient</b>. Regarde l\'animation : la touche qui clignote, et le doigt qui y va. Ne regarde pas tes mains !';
};

export const TYPING_SKILLS = LESSONS.map((L, i) => ({
  id: typingSkillId(L.id), unit: 'clavier', year: L.year, optional: true,
  prereqs: i ? [typingSkillId(LESSONS[i - 1].id)] : [],
  icon: L.icon, title: L.title,
  desc: 'Il faut un vrai clavier (ordinateur, ou tablette avec clavier).',
  lesson: i,
  intro: { rule: ruleOf(L), anim: { id: 'typing', lesson: i } },
}));
