// How guided an exercise is, from its level and the profile's « Aide
// renforcée » switch (Réglages). Stage 1 is the most guided: the app says
// what to do at each step and checks each digit as it is typed; the stages
// after it take the help away one piece at a time.
//
// With the extra help on, every level stays one or two stages more guided,
// for students who need the steps said out loud for longer (an autistic
// student, a student who panics on a blank page…).

import { activeProfile } from '../store.js';

export const extraHelp = () => !!activeProfile()?.settings?.extraHelp;

// stages: the stage of each level 1..5 without, then with, the extra help.
export function stageOf(level, stages, extra = extraHelp()) {
  const row = extra ? stages.extra : stages.normal;
  return row[Math.max(1, Math.min(5, level)) - 1];
}
