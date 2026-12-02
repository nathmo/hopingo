// Typing items for the path: one line to type (item type « typing »,
// mounted by js/ui/typing-item.js). The keyboard layout is the student's
// (profile.typing.layout), else the default of the language.

import { t, LANG } from '../i18n.js';
import { LESSONS, drillLine } from './lessons.js';
import { defaultLayout, LAYOUTS } from './layouts.js';
import { typingSkillId } from './skills.js';

export const GEN = {};

// Words a minute a level expects (5 characters a word): the line is « slow » beyond that.
const PACE = [0, 6, 8, 10, 13, 16];

export const layoutOf = (profile) => (LAYOUTS[profile?.typing?.layout] ? profile.typing.layout : defaultLayout(LANG));

LESSONS.forEach((L, i) => {
  const skill = typingSkillId(L.id);
  GEN[skill] = (level, rng, profile) => {
    const layout = layoutOf(profile);
    const text = drillLine(i, layout, LANG, level, rng);
    return {
      skill, level, type: 'typing', lesson: i, layout, text,
      prompt: t('Tape cette ligne, sans regarder tes doigts.'),
      baits: [], solution: [],
      expectedSec: Math.round((text.length / 5 / PACE[level]) * 60),
      key: `${skill}:${text}`,
    };
  };
});
