// The topic a student chose to work on (« Physique », « Python »…): the
// chip next to the name in the top bar. Traps and progress are shown for
// that topic only; null means every topic. Saved in the profile.

import { TOPIC_BY_ID, topicOf } from '../content/topics.js';
import { RULE_BY_ID } from '../math/malrules.js';

export const focusTopic = (p) => (p?.focusTopic && TOPIC_BY_ID[p.focusTopic] ? p.focusTopic : null);

export function setFocusTopic(p, id) {
  p.focusTopic = id && TOPIC_BY_ID[id] ? id : null;
}

// Is a skill (or a trap, by the skill that owns it) in the chosen topic?
export const skillInFocus = (p, skillId) => !focusTopic(p) || topicOf(skillId) === focusTopic(p);
export const trapInFocus = (p, ruleId) => !focusTopic(p) || (RULE_BY_ID[ruleId] && topicOf(RULE_BY_ID[ruleId].skill) === focusTopic(p));
