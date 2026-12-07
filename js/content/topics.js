// The big topics of the home screen. A topic gathers chapters (units); its
// page is one vertical trail per chapter (js/engine/trail.js). A skill
// belongs to the topic of its unit, unless SKILL_TOPIC moves it (the
// systems of equations open linear algebra).
//
// `years: false`: the school year is not shown in that topic (Python,
// physics, typing are not tied to a class).

import { UNITS, SKILLS, SKILL_BY_ID, unitPath } from './skills.js';

export const TOPICS = [
  { id: 'calcul', icon: '🔢', color: '#7c5cff', years: true, title: 'Arithmétique et algèbre',
    desc: 'Calcul, fractions, puissances, calcul littéral, équations.',
    units: ['calcul', 'fractions', 'relatifs', 'arithmetique', 'proportion', 'puissances', 'racines', 'melanges', 'algebre', 'factorisation', 'equations', 'formules', 'second', 'rationnelles', 'logique', 'polynomes', 'complexes'] },
  { id: 'geometrie', icon: '📐', color: '#0ca678', years: true, title: 'Géométrie et mesures',
    desc: 'Unités, aires, volumes, Pythagore, trigonométrie, vecteurs.',
    units: ['unites', 'geometrie', 'trigo', 'geoan', 'coniques'] },
  { id: 'analyse', icon: '📈', color: '#f76707', years: true, title: 'Fonctions et analyse',
    desc: 'Fonctions, graphiques, dérivées, intégrales.',
    units: ['fonctions', 'synthese', 'analyse0', 'explog', 'recurrence', 'fonctions-g', 'analyse1', 'analyse2', 'numerique', 'vecto', 'cplx', 'fourier'] },
  { id: 'alglin', icon: '🧮', color: '#1c7ed6', years: true, title: 'Algèbre linéaire',
    desc: 'Systèmes d\'équations, vecteurs, matrices.',
    units: ['alglin', 'matrices'] },
  { id: 'proba', icon: '🎲', color: '#d6336c', years: true, title: 'Probabilités et statistique',
    desc: 'Compter, le hasard, les données.',
    units: ['combi', 'proba'] },
  { id: 'python', icon: '🐍', color: '#1971c2', years: false, title: 'Python',
    desc: 'Programmer, pas à pas, et le terminal.',
    units: ['python'] },
  { id: 'physique', icon: '⚡', color: '#e8590c', years: false, title: 'Physique',
    desc: 'Grandeurs, énergie, la recette des problèmes.',
    units: ['phys-outils', 'energie', 'recette', 'incertitudes'] },
  { id: 'clavier', icon: '⌨️', color: '#495057', years: false, title: 'Clavier',
    desc: 'Taper à dix doigts (facultatif).',
    units: ['clavier'] },
];

// Skills that live in another topic than their unit.
const SKILL_TOPIC = { 'eq-systems': 'alglin' };

export const TOPIC_BY_ID = Object.fromEntries(TOPICS.map((x) => [x.id, x]));
const UNIT_TOPIC = Object.fromEntries(TOPICS.flatMap((x) => x.units.map((u) => [u, x.id])));

export const topicOfUnit = (unitId) => UNIT_TOPIC[unitId];
export const topicOf = (skillId) => SKILL_TOPIC[skillId] || UNIT_TOPIC[SKILL_BY_ID[skillId]?.unit];

const READY = new Set(UNITS.filter((u) => u.ready).map((u) => u.id));

// The order of a trail: the order of the unit, except that a stop never
// comes before one of the same chapter that it needs.
function pathOrder(ids) {
  const inside = new Set(ids);
  const out = [];
  const placed = new Set();
  const rest = [...ids];
  while (rest.length) {
    const i = rest.findIndex((id) => SKILL_BY_ID[id].prereqs.every((q) => !inside.has(q) || placed.has(q)));
    const [id] = rest.splice(i < 0 ? 0 : i, 1);
    out.push(id);
    placed.add(id);
  }
  return out;
}

let SECTIONS = null;
// The chapters of a topic, in the order of their first skill (a moved
// skill opens its new topic), each with its skills in path order.
// → [{ unit, skills: [ids] }]
export function topicSections(topicId) {
  if (!SECTIONS) {
    SECTIONS = {};
    const firstIndex = Object.fromEntries(SKILLS.map((s, i) => [s.id, i]));
    for (const x of TOPICS) {
      const list = [];
      // Units of the topic, and units that lend it a skill.
      const units = [...x.units, ...Object.entries(SKILL_TOPIC).filter(([, tp]) => tp === x.id).map(([id]) => SKILL_BY_ID[id].unit)];
      for (const uid of [...new Set(units)]) {
        if (!READY.has(uid)) continue;
        const skills = pathOrder(unitPath(uid).filter((s) => topicOf(s.id) === x.id).map((s) => s.id));
        if (skills.length) list.push({ unit: UNITS.find((u) => u.id === uid), skills });
      }
      // By the year of the first skill, then by the order of the units.
      const startYear = (sec) => SKILL_BY_ID[sec.skills[0]].year;
      list.sort((a, b) => startYear(a) - startYear(b) || firstIndex[a.skills[0]] - firstIndex[b.skills[0]]);
      SECTIONS[x.id] = list;
    }
  }
  return SECTIONS[topicId] || [];
}

export const topicSkills = (topicId) => topicSections(topicId).flatMap((sec) => sec.skills);
