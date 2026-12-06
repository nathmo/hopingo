// Placement skim: a short binary search along the path, starting from the
// student's school year, to find where to begin. About 4-7 questions.
//
// With {unit}, the search runs along one unit's skills in topological
// order (the module's entry test). Skills of other units the module needs
// and the student has not reached yet come first, so a good test opens the
// module from anywhere on the map.
//
// Grace: the first question of a test is a warm-up. Its speed does not
// count, and a first miss is asked again (another question, same skill)
// before the search moves down. From BA1 on (spec §8.4), the first
// placement searches the school and gymnase path (years below 13), then
// each university unit of the earlier years, one after the other.
//
// Window: the search along the school path stays within ±3 school years of
// the year the student chose (WINDOW). Skills below the window count as
// known, skills above it stay to learn. The years below the window are only
// opened (a second search) when the student knows nothing of the window.

import {
  SKILLS, SKILL_BY_ID, UNITS, skimStartIndex, unitPath, isUniversity, TRACKS, hasTrack,
} from '../content/skills.js';
import { generate } from '../content/generators.js';
import { applyPlacement, applyUnitPlacement, recordTraps, isSatisfied } from './learner.js';

const MAX_QUESTIONS = 7;
const MAX_UNIT_QUESTIONS = 4;
// How many school years around the chosen year the placement looks at.
export const WINDOW = 3;

const minYear = (path) => Math.min(...path.map((s) => s.year));

// Skills of other units that the unit's skills need (directly or not) and
// that the student has not reached, in path order.
export function missingEntry(profile, unit) {
  const own = new Set(unitPath(unit).map((s) => s.id));
  const need = new Set();
  const visit = (id) => {
    for (const q of SKILL_BY_ID[id].prereqs) {
      if (own.has(q) || need.has(q) || isSatisfied(profile.skills[q])) continue;
      need.add(q);
      visit(q);
    }
  };
  for (const id of own) visit(id);
  return SKILLS.filter((s) => need.has(s.id)).map((s) => s.id);
}

// The year the student works at: the chosen year, moved by the track.
export function effectiveYear(profile) {
  const shift = TRACKS.find((x) => x.id === profile.track)?.shift ?? 0;
  return profile.year + (hasTrack(profile.year) ? shift : 0);
}

// The part of the school path (skills of years below `below`) within
// ±WINDOW years of the student's year: [from, to) as indices of SKILLS.
export function placementWindow(profile, below = 13) {
  const year = Math.min(effectiveYear(profile), below);
  let from = SKILLS.findIndex((s) => !(s.optional || s.elective) && s.year >= year - WINDOW);
  if (from < 0) from = SKILLS.length;
  let to = from;
  SKILLS.forEach((s, i) => { if (!(s.optional || s.elective) && s.year < below && s.year <= year + WINDOW) to = i + 1; });
  return { from, to: Math.max(from, to) };
}

// The school segment of a placement: the window, its first skill index as
// offset (every skill before it counts as known unless the window shows
// that the student knows nothing of it).
function schoolSegment(profile, below, start) {
  const { from, to } = placementWindow(profile, below);
  const year = Math.min(effectiveYear(profile), below);
  // Skills of later years that the topological order slips in are left out.
  const order = SKILLS.slice(from, to).filter((s) => !(s.optional || s.elective) && s.year < below && Math.abs(s.year - year) <= WINDOW).map((s) => s.id);
  return { unit: null, order, offset: from, end: to, start: Math.max(0, Math.min(order.length - 1, start - from)), max: MAX_QUESTIONS };
}

// The searches a placement runs: [{unit|null, order: [skill ids], start, max, entry?, offset?}]
// (entry: how many skills of other units come first in order; offset: the
// index in SKILLS of the first skill of a school segment).
export function placementPlan(profile, unit = null) {
  if (unit) {
    const before = missingEntry(profile, unit);
    const order = [...before, ...unitPath(unit).map((s) => s.id)];
    // With missing prerequisites, the first question is the module's first
    // skill: right, and everything it needs counts as known.
    if (before.length) {
      const max = Math.min(MAX_QUESTIONS, Math.max(MAX_UNIT_QUESTIONS, Math.ceil(Math.log2(order.length + 1)) + 1));
      return [{ unit, order, start: before.length, max, entry: before.length }];
    }
    return [{ unit, order, start: Math.floor(order.length / 2), max: MAX_UNIT_QUESTIONS }];
  }
  if (!isUniversity(profile.year)) {
    return [schoolSegment(profile, Infinity, skimStartIndex(profile.year, profile.track))];
  }
  const school = schoolSegment(profile, 13, SKILLS.length);
  const plan = [school];
  const uniUnits = UNITS.map((u) => ({ u, path: unitPath(u.id) }))
    .filter(({ path }) => path.length && minYear(path) >= 13 && minYear(path) < profile.year)
    .sort((a, b) => minYear(a.path) - minYear(b.path));
  for (const { u, path } of uniUnits) plan.push({ unit: u.id, order: path.map((s) => s.id), start: path.length - 1, max: MAX_UNIT_QUESTIONS });
  return plan;
}

export class Skim {
  constructor(profile, rng, { unit = null } = {}) {
    this.profile = profile;
    this.rng = rng;
    this.unit = unit;
    this.plan = placementPlan(profile, unit);
    this.part = -1;
    this.count = 0;
    this.log = [];
    this.results = [];
    this.graceUsed = false;
    this.nextPart();
  }

  // The first question of the test, or its second chance.
  get warmup() { return this.count === 0; }

  nextPart() {
    if (this.seg) {
      const boundary = Math.min(this.lo, this.hi);
      this.results.push({ unit: this.seg.unit, boundary, order: this.seg.order, entry: this.seg.entry || 0, offset: this.seg.offset ?? null, end: this.seg.end, below: !!this.seg.below });
      // Nothing known in the window: only then the years below it are
      // searched too, right after it.
      if (!this.seg.unit && this.seg.offset > 0 && boundary === 0 && !this.seg.below) {
        const order = SKILLS.slice(0, this.seg.offset).filter((s) => !(s.optional || s.elective)).map((s) => s.id);
        this.plan.splice(this.part + 1, 0, { unit: null, order, offset: 0, end: this.seg.offset, start: order.length - 1, max: MAX_QUESTIONS, below: true });
      }
    }
    this.part += 1;
    this.seg = this.plan[this.part] || null;
    if (!this.seg) return;
    this.lo = 0; // every skill before lo is known
    this.hi = this.seg.order.length; // the skill at hi is not known
    this.idx = Math.max(0, Math.min(this.seg.start, this.seg.order.length - 1));
    this.partCount = 0;
  }

  get total() { return this.plan.reduce((s, x) => s + x.max, 0); }
  get progress() {
    if (!this.seg) return 1;
    const left = this.lo >= this.hi ? 0 : Math.ceil(Math.log2(this.hi - this.lo + 1));
    return Math.min(0.95, this.count / Math.max(4, this.count + left + (this.plan.length - this.part - 1) * 2));
  }

  next() {
    while (this.seg && (this.lo >= this.hi || this.partCount >= this.seg.max)) this.nextPart();
    if (!this.seg) return null;
    const skill = this.seg.order[this.idx];
    let item = generate(skill, 3, this.rng);
    // The skim wants a quick answer, not a guided walk-through.
    if (item.type === 'steps' || item.type === 'lines') item = { ...item, mode: 'free', noHints: true, hints: [] };
    return { ...item, skim: true };
  }

  // known: answered right without struggling (a line corrected on the way
  // is a struggle). The warm-up only needs to be right. Returns {again}
  // when the warm-up is asked again.
  answer(item, { correct, slow, rules, ambiguous, corrected = false }) {
    if (!correct && rules?.length) recordTraps(this.profile, { correct: false, rules, ambiguous });
    if (this.warmup && !correct && !this.graceUsed) {
      this.graceUsed = true;
      this.log.push({ skill: item.skill, known: false, grace: true });
      return { again: true };
    }
    const known = correct && (this.warmup || (!slow && !corrected));
    this.count += 1;
    this.partCount += 1;
    this.log.push({ skill: item.skill, known });
    if (known) this.lo = this.idx + 1;
    else this.hi = this.idx;
    this.idx = Math.floor((this.lo + this.hi) / 2);
    return { again: false };
  }

  finish() {
    while (this.seg) this.nextPart();
    let first = null;
    // A search below the window replaces the window's own result (it knew nothing of it).
    const opened = this.results.some((r) => r.below);
    const results = this.results.filter((r) => !(opened && r.offset != null && !r.below && !r.unit));
    // The index in SKILLS of a school segment's boundary.
    const global = (r) => (r.boundary < r.order.length ? SKILL_BY_ID[r.order[r.boundary]].index : r.end);
    for (const r of results) {
      if (r.unit) applyUnitPlacement(this.profile, r.unit, r.boundary, r.order);
      // A school segment: what lies below it, and what was shown known in it.
      else if (r.offset != null) {
        applyPlacement(this.profile, r.offset, r.order.slice(0, r.boundary));
        this.profile.placement.boundary = global(r);
      } else applyPlacement(this.profile, r.boundary);
      if (first === null && r.order[r.boundary]) first = r.order[r.boundary];
      else if (first === null && r.offset != null) first = SKILLS.find((s, i) => i >= r.offset && !(s.optional || s.elective) && !this.profile.skills[s.id]?.testedOut)?.id ?? null;
    }
    const main = results[0];
    // The boundary inside the unit (the entry skills of other units aside),
    // or the index in the school path.
    return { boundary: Math.max(0, (main.offset != null ? global(main) : main.boundary) - main.entry), skill: first, unit: this.unit };
  }
}
