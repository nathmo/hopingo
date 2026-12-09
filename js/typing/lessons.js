// The typing course (in the spirit of Klavaro): each lesson brings one or
// two keys, always in the same order whatever the layout (lessons name
// physical keys), and the drill mixes the new keys with the ones already
// learnt, then words made only of known letters.

import { LAYOUTS, keysOf, strokesOf } from './layouts.js';

// [id, title, physical keys introduced, options]
export const LESSONS = [
  { id: 'home-fj', icon: 'F J', year: 5, title: 'Les index : F et J', keys: ['KeyF', 'KeyJ', 'Space'] },
  { id: 'home-dk', icon: 'D K', year: 5, title: 'Les majeurs : D et K', keys: ['KeyD', 'KeyK'] },
  { id: 'home-sl', icon: 'S L', year: 5, title: 'Les annulaires : S et L', keys: ['KeyS', 'KeyL'] },
  { id: 'home-a', icon: 'A', year: 5, title: 'Les auriculaires', keys: ['KeyA', 'Semicolon'] },
  { id: 'home-gh', icon: 'G H', year: 5, title: 'Les index s\'étirent : G et H', keys: ['KeyG', 'KeyH'] },
  { id: 'home-all', icon: '↻', year: 5, title: 'Révision : la rangée de repos', keys: [], review: true },
  { id: 'top-ei', icon: 'E I', year: 6, title: 'En haut : E et I', keys: ['KeyE', 'KeyI'] },
  { id: 'top-ru', icon: 'R U', year: 6, title: 'En haut : R et U', keys: ['KeyR', 'KeyU'] },
  { id: 'top-ty', icon: 'T', year: 6, title: 'En haut : les index au milieu', keys: ['KeyT', 'KeyY'] },
  { id: 'top-wo', icon: 'W O', year: 6, title: 'En haut : les annulaires', keys: ['KeyW', 'KeyO'] },
  { id: 'top-qp', icon: 'Q P', year: 6, title: 'En haut : les auriculaires', keys: ['KeyQ', 'KeyP'] },
  { id: 'top-all', icon: '↻', year: 6, title: 'Révision : deux rangées', keys: [], review: true },
  { id: 'bot-vm', icon: 'V M', year: 7, title: 'En bas : les index', keys: ['KeyV', 'KeyM'] },
  { id: 'bot-c', icon: 'C', year: 7, title: 'En bas : les majeurs', keys: ['KeyC', 'Comma'] },
  { id: 'bot-x', icon: 'X', year: 7, title: 'En bas : les annulaires', keys: ['KeyX', 'Period'] },
  { id: 'bot-bn', icon: 'B N', year: 7, title: 'En bas : les derniers', keys: ['KeyZ', 'KeyB', 'KeyN'] },
  { id: 'letters', icon: 'abc', year: 7, title: 'Toutes les lettres : des mots', keys: [], review: true, words: true },
  { id: 'shift', icon: '⇧', year: 8, title: 'Les majuscules avec Maj', keys: ['ShiftLeft', 'ShiftRight'], capitals: true },
  { id: 'digits-l', icon: '123', year: 8, title: 'Les chiffres 1 à 5', keys: ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'], digits: true },
  { id: 'digits-r', icon: '890', year: 8, title: 'Les chiffres 6 à 0', keys: ['Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'], digits: true },
  { id: 'sentences', icon: '¶', year: 8, title: 'Des phrases', keys: [], review: true, sentences: true },
];

// The keys known at a lesson (it included).
export function knownCodes(index) {
  return [...new Set(LESSONS.slice(0, index + 1).flatMap((l) => l.keys))];
}

// The characters a set of physical keys writes in a layout (unshifted,
// letters and the few signs of the lessons).
export function charsOf(layoutId, codes) {
  const keys = keysOf(layoutId);
  const out = [];
  for (const c of codes) {
    if (c === 'Space' || c.startsWith('Shift')) continue;
    const k = keys.find((x) => x.code === c);
    if (k && k.normal && !k.special && k.normal.length === 1) out.push(k.normal);
  }
  return out;
}

const isLetter = (c) => /\p{L}/u.test(c);

// Words for the drills.
export const WORDS = {
  fr: `la le les de des un une et est il elle on nous vous ils sa sa ses ma mes ta tes du au aux par pour sur sous dans avec sans mais ou donc car
    ami amie fil fils sel sale salle dalle halle file fille kilo lilas jade jaja dada glas gala salade falaise
    ici aile elle lire rire dire fier rude sud jus rue riz tir tirer lier sale terre table tasse tarte tirelire
    idée été école année étoile énergie café thé clé fée bébé fusée
    eau faire dire voir avoir aller venir partir sortir mettre prendre donner jouer manger chanter danser
    chat chien cheval souris lapin oiseau poisson tortue vache mouton cochon poule canard
    maison jardin classe ecole livre cahier crayon stylo gomme regle sac table chaise porte
    rouge vert bleu jaune noir blanc gris rose orange violet
    pomme poire banane fraise cerise orange citron raisin melon prune
    soleil lune etoile nuage pluie neige vent mer lac montagne bois
    calcul fraction nombre chiffre somme produit carre racine virgule unite metre litre gramme seconde force vitesse
    matin midi soir nuit jour semaine mois hier demain toujours souvent jamais parfois
    grand petit long court haut bas lent rapide facile difficile juste faux vrai`,
  en: `the a an and of to in is it he she we you they his her my our your for on at by with but or so if as
    all ask fall hall salad glass flag dash sash lad lass gall jag gag
    sit fire tire dire rude true tree rider fruit desk street sister letter little sweet tile
    eat see be do go make take give play sing dance write read speak think know learn
    cat dog horse mouse rabbit bird fish turtle cow sheep pig hen duck
    house garden class school book pencil pen ruler bag table chair door window
    red green blue yellow black white grey pink orange purple
    apple pear banana strawberry cherry lemon grape melon plum
    sun moon star cloud rain snow wind sea lake mountain forest river
    sum fraction number digit product square root comma unit metre litre gram second energy force speed power mass
    morning noon evening night day week month year today tomorrow always often never sometimes
    big small long short high low slow fast easy hard right wrong true`,
};

export const SENTENCES = {
  fr: [
    'Le chat dort sur la chaise.', 'Nous mangeons une pomme rouge.', 'La lune brille dans la nuit.',
    'Il pleut sur le lac.', 'Elle range ses livres dans son sac.', 'Un litre vaut mille millilitres.',
    'Une vitesse se mesure en km par heure.', 'Je calcule la somme de deux fractions.',
    'Demain, nous irons sur la montagne.', 'Le vent souffle sur la mer.',
  ],
  en: [
    'The cat sleeps on the chair.', 'We eat a red apple.', 'The moon shines at night.',
    'It rains on the lake.', 'She puts her books in her bag.', 'One litre is a thousand millilitres.',
    'Speed is measured in metres per second.', 'I add two fractions together.',
    'Tomorrow we will go to the mountains.', 'The wind blows over the sea.',
  ],
};

const wordList = (lang) => [...new Set(WORDS[lang === 'en' ? 'en' : 'fr'].split(/\s+/).filter(Boolean))];

// Words made only of the allowed characters.
export function wordsWith(lang, allowed, must = []) {
  const set = new Set(allowed);
  return wordList(lang).filter((w) => [...w].every((c) => set.has(c)) && (!must.length || must.some((c) => w.includes(c))));
}

// A small seeded random generator (the drills are reproducible in tests).
function rngOf(seed) {
  let s = seed >>> 0 || 1;
  const next = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  return { next, pick: (a) => a[Math.floor(next() * a.length)], int: (a, b) => a + Math.floor(next() * (b - a + 1)) };
}

// The text of a lesson: lines of about `width` characters. → [line, ...]
export function lessonText(index, layoutId, lang = 'fr', seed = Date.now()) {
  const L = LESSONS[index];
  const rng = rngOf(seed);
  const known = charsOf(layoutId, knownCodes(index)).filter(isLetter);
  const fresh = charsOf(layoutId, L.keys).filter(isLetter);
  const signs = charsOf(layoutId, knownCodes(index)).filter((c) => !isLetter(c) && !/\d/.test(c));
  const lines = [];
  const width = 42;
  const line = (make) => {
    const parts = [];
    while (parts.join(' ').length < width - 6) parts.push(make());
    return parts.join(' ');
  };
  // A group of 2 to 5 characters, mostly new ones.
  const group = (pool, weightFresh) => {
    const n = rng.int(2, 5);
    let g = '';
    for (let i = 0; i < n; i++) g += fresh.length && rng.next() < weightFresh ? rng.pick(fresh) : rng.pick(pool);
    return g;
  };
  if (L.digits) {
    const digits = charsOf(layoutId, L.keys);
    for (let i = 0; i < 3; i++) lines.push(line(() => Array.from({ length: rng.int(2, 4) }, () => rng.pick(digits)).join('')));
    const words = wordsWith(lang, known);
    lines.push(line(() => (rng.next() < 0.5 ? rng.pick(digits) + rng.pick(digits) : rng.pick(words.length ? words : known))));
    return lines;
  }
  if (L.capitals) {
    const words = wordsWith(lang, known).filter((w) => strokesOf(layoutId, w[0].toUpperCase()));
    for (let i = 0; i < 4; i++) lines.push(line(() => { const w = rng.pick(words); return w[0].toUpperCase() + w.slice(1); }));
    return lines;
  }
  if (L.sentences) {
    const list = SENTENCES[lang === 'en' ? 'en' : 'fr'];
    const chosen = [];
    while (chosen.length < 4) { const s = rng.pick(list); if (!chosen.includes(s)) chosen.push(s); }
    return chosen;
  }
  if (!L.review) {
    // New keys alone, then mixed with the known ones.
    lines.push(line(() => group(fresh.length ? fresh : known, 1)));
    lines.push(line(() => group(known, 0.6)));
  }
  lines.push(line(() => group(known, L.review ? 0 : 0.4)));
  const words = wordsWith(lang, [...known, ...(L.words ? signs : [])], L.review ? [] : fresh);
  if (words.length >= 4) {
    lines.push(line(() => rng.pick(words)));
    if (L.review) lines.push(line(() => rng.pick(words)));
  } else {
    lines.push(line(() => group(known, 0.3)));
    if (L.review) lines.push(line(() => group(known, 0)));
  }
  return lines;
}

// One line of a lesson for the path (js/typing/items.js): the higher the
// level, the more known keys and words, and the longer the line.
// rng: {next, pick, int} (js/content/random.js).
export function drillLine(index, layoutId, lang, level, rng) {
  const L = LESSONS[index];
  const known = charsOf(layoutId, knownCodes(index)).filter(isLetter);
  const fresh = charsOf(layoutId, L.keys).filter(isLetter);
  const width = 16 + 5 * level;
  const fill = (make) => {
    const parts = [];
    while (parts.join(' ').length < width - 4) parts.push(make());
    return parts.join(' ');
  };
  const group = (weightFresh) => {
    let g = '';
    const n = rng.int(2, 4);
    for (let i = 0; i < n; i++) g += fresh.length && rng.next() < weightFresh ? rng.pick(fresh) : rng.pick(known);
    return g;
  };
  if (L.sentences) return rng.pick(SENTENCES[lang === 'en' ? 'en' : 'fr']);
  if (L.digits) {
    const digits = charsOf(layoutId, L.keys);
    const words = wordsWith(lang, known);
    return fill(() => (level >= 4 && rng.next() < 0.4 ? rng.pick(words) : Array.from({ length: rng.int(1, 1 + Math.min(3, level)) }, () => rng.pick(digits)).join('')));
  }
  const words = wordsWith(lang, known, L.review || L.capitals ? [] : fresh);
  if (L.capitals) {
    const caps = wordsWith(lang, known).filter((w) => strokesOf(layoutId, w[0].toUpperCase()));
    return fill(() => { const w = rng.pick(caps); return level === 1 || rng.next() < 0.6 ? w[0].toUpperCase() + w.slice(1) : w; });
  }
  if (level >= 4 && words.length >= 4) return fill(() => rng.pick(words));
  if (level === 3 && words.length >= 4) return fill(() => (rng.next() < 0.5 ? rng.pick(words) : group(0.4)));
  return fill(() => group(L.review ? 0 : level === 1 ? 1 : 0.6));
}

// Results of a run: accuracy in [0, 1], words per minute (5 characters a word).
export function scoreOf({ chars, errors, seconds }) {
  const accuracy = chars + errors ? chars / (chars + errors) : 0;
  const wpm = seconds > 0 ? (chars / 5) / (seconds / 60) : 0;
  return { accuracy, wpm };
}

// Stars: 1 at 95 % right (accepted from 94 %), 2 from 15 words a minute, 3 from 25.
export function starsOf({ accuracy, wpm }) {
  if (accuracy < 0.94) return 0;
  if (wpm >= 25) return 3;
  if (wpm >= 15) return 2;
  return 1;
}

export const layoutIds = () => Object.keys(LAYOUTS);
