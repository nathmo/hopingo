// How long a student may do nothing before the lesson nudges them
// (js/ui/screens/lesson.js): the exercise's own next move, else the method.

import { SKILL_BY_ID } from '../content/skills.js';

// Seconds without any action before a nudge: 30 on a simple question
// (fractions, mental arithmetic, a guided step), more on a long one.
export function idleDelay(item) {
  if (!item) return 30;
  const def = SKILL_BY_ID[item.skill];
  if (['recipe', 'problem', 'lines', 'code', 'blocks', 'table', 'matrix', 'plot', 'domain'].includes(item.type)) return 90;
  if ((def?.year ?? 0) >= 12) return 90;
  if (item.type === 'fact' || item.type === 'mcq' || item.type === 'convtable' || item.type === 'typing' || item.mode === 'guided' || item.mode === 'tap') return 30;
  if ((item.level ?? 1) <= 2 || (def?.year ?? 0) <= 9) return 30;
  return 60;
}
