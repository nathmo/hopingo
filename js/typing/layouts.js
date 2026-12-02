// Keyboards for the typing course (js/ui/screens/typing.js): the physical
// keys of an ISO keyboard, what each layout writes on them, and the finger
// that presses each key (the ten-finger method, home row a s d f / j k l).
//
// A key is {code, x, y, w, row, normal, shift, finger}: code is the
// KeyboardEvent.code of the physical key, x/y/w in key units (1 = one
// letter key), finger one of LP LR LM LI LT RT RI RM RR RP (left/right,
// pinky ring middle index thumb).

export const FINGERS = ['LP', 'LR', 'LM', 'LI', 'LT', 'RT', 'RI', 'RM', 'RR', 'RP'];
// With their article, as in « avec {f} » (with {f}).
export const FINGER_NAMES = {
  LP: 'l\'auriculaire gauche', LR: 'l\'annulaire gauche', LM: 'le majeur gauche', LI: 'l\'index gauche', LT: 'le pouce gauche',
  RT: 'le pouce droit', RI: 'l\'index droit', RM: 'le majeur droit', RR: 'l\'annulaire droit', RP: 'l\'auriculaire droit',
};
// The key each finger rests on.
export const HOME = { LP: 'KeyA', LR: 'KeyS', LM: 'KeyD', LI: 'KeyF', LT: 'Space', RT: 'Space', RI: 'KeyJ', RM: 'KeyK', RR: 'KeyL', RP: 'Semicolon' };

// The physical rows: codes, where the row starts (key units), finger of
// each key. Row 3 starts with the ISO key next to left Shift.
const ROWS = [
  { x: 0, keys: ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'],
    fingers: ['LP', 'LP', 'LR', 'LM', 'LI', 'LI', 'RI', 'RI', 'RM', 'RR', 'RP', 'RP', 'RP'] },
  { x: 1.5, keys: ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'],
    fingers: ['LP', 'LR', 'LM', 'LI', 'LI', 'RI', 'RI', 'RM', 'RR', 'RP', 'RP', 'RP'] },
  { x: 1.75, keys: ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Backslash'],
    fingers: ['LP', 'LR', 'LM', 'LI', 'LI', 'RI', 'RI', 'RM', 'RR', 'RP', 'RP', 'RP'] },
  { x: 1.25, keys: ['IntlBackslash', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'],
    fingers: ['LP', 'LP', 'LR', 'LM', 'LI', 'LI', 'RI', 'RI', 'RM', 'RR', 'RP'] },
];
// Keys that write nothing but are drawn: [code, x, y, w, label, finger].
const SPECIAL = [
  ['Tab', 0, 1, 1.5, '⇥', 'LP'], ['CapsLock', 0, 2, 1.75, '⇪', 'LP'], ['Enter', 13.75, 2, 1.25, '⏎', 'RP'],
  ['ShiftLeft', 0, 3, 1.25, '⇧', 'LP'], ['ShiftRight', 12.25, 3, 2.75, '⇧', 'RP'],
  ['Backspace', 13, 0, 2, '⌫', 'RP'], ['Space', 3.75, 4, 7, '', 'T'],
];

// What each layout writes: code → [normal, with Shift]. Dead keys (^ ¨ `)
// are left out of the lessons.
const L = (pairs) => Object.fromEntries(pairs.map(([c, n, s]) => [c, [n, s]]));
const LETTERS = (keys, chars) => keys.map((k, i) => [k, chars[i], chars[i].toUpperCase()]);
const DIGITS = 'Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0'.split(' ');

const CH_COMMON = [
  ...LETTERS(['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'], 'qwertzuiop'),
  ...LETTERS(['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL'], 'asdfghjkl'),
  ...LETTERS(['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM'], 'yxcvbnm'),
  ['Backquote', '§', '°'], ['Minus', "'", '?'], ['Equal', '^', '`'],
  ...DIGITS.map((k, i) => [k, String((i + 1) % 10), '+"*ç%&/()='[i]]),
  ['IntlBackslash', '<', '>'], ['Comma', ',', ';'], ['Period', '.', ':'], ['Slash', '-', '_'],
  ['BracketRight', '¨', '!'], ['Backslash', '$', '£'],
];

export const LAYOUTS = {
  'ch-fr': {
    label: 'Suisse romande (QWERTZ)',
    map: L([...CH_COMMON, ['BracketLeft', 'è', 'ü'], ['Semicolon', 'é', 'ö'], ['Quote', 'à', 'ä']]),
  },
  'ch-de': {
    label: 'Suisse alémanique (QWERTZ)',
    map: L([...CH_COMMON, ['BracketLeft', 'ü', 'è'], ['Semicolon', 'ö', 'é'], ['Quote', 'ä', 'à']]),
  },
  us: {
    label: 'US / UK (QWERTY)',
    map: L([
      ...LETTERS(['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'], 'qwertyuiop'),
      ...LETTERS(['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL'], 'asdfghjkl'),
      ...LETTERS(['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM'], 'zxcvbnm'),
      ['Backquote', '`', '~'], ['Minus', '-', '_'], ['Equal', '=', '+'],
      ...DIGITS.map((k, i) => [k, String((i + 1) % 10), '!@#$%^&*()'[i]]),
      ['BracketLeft', '[', '{'], ['BracketRight', ']', '}'], ['Semicolon', ';', ':'], ['Quote', "'", '"'], ['Backslash', '\\', '|'],
      ['Comma', ',', '<'], ['Period', '.', '>'], ['Slash', '/', '?'],
    ]),
  },
  fr: {
    label: 'France (AZERTY)',
    map: L([
      ...LETTERS(['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'], 'azertyuiop'),
      ...LETTERS(['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'], 'qsdfghjklm'),
      ...LETTERS(['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN'], 'wxcvbn'),
      ['Backquote', '²', ''], ['Minus', ')', '°'], ['Equal', '=', '+'],
      ...DIGITS.map((k, i) => [k, '&é"\'(-è_çà'[i], String((i + 1) % 10)]),
      ['BracketLeft', '^', '¨'], ['BracketRight', '$', '£'], ['Quote', 'ù', '%'], ['Backslash', '*', 'µ'],
      ['IntlBackslash', '<', '>'], ['KeyM', ',', '?'], ['Comma', ';', '.'], ['Period', ':', '/'], ['Slash', '!', '§'],
    ]),
  },
};

// The keys of a layout, ready to draw.
export function keysOf(layoutId) {
  const map = LAYOUTS[layoutId].map;
  const out = [];
  ROWS.forEach((r, row) => r.keys.forEach((code, i) => {
    const [normal = '', shift = ''] = map[code] || [];
    out.push({ code, x: r.x + i, y: row, w: 1, row, normal, shift, finger: r.fingers[i] });
  }));
  for (const [code, x, y, w, label, finger] of SPECIAL) out.push({ code, x, y, w, row: y, normal: label, shift: '', finger, special: true });
  return out;
}

// char → [{code, finger}] to press: the key, and the Shift of the other
// hand for a shifted character. null when the layout cannot write it.
export function strokesOf(layoutId, ch) {
  if (ch === ' ') return [{ code: 'Space', finger: 'T' }];
  const keys = keysOf(layoutId);
  for (const k of keys) {
    if (k.special) continue;
    if (k.normal === ch) return [{ code: k.code, finger: k.finger }];
  }
  for (const k of keys) {
    if (k.special || k.shift !== ch) continue;
    const left = k.finger.startsWith('L');
    return [{ code: k.code, finger: k.finger }, left ? { code: 'ShiftRight', finger: 'RP' } : { code: 'ShiftLeft', finger: 'LP' }];
  }
  return null;
}

// The thumb that presses Space: the one of the hand that did not type the
// previous character (right thumb by default).
export const thumbFor = (prevFinger) => (prevFinger && prevFinger.startsWith('R') ? 'LT' : 'RT');

// The default layout for a language of the app.
export const defaultLayout = (lang) => (lang === 'en' ? 'ch-de' : 'ch-fr');
