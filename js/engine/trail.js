// The trail of a chapter on a topic page: its skills one under the other,
// swinging gently left and right like a footpath. Every step goes down, so
// the line can never cross itself. When the school year changes, a thin
// dashed line with the year is put between two stops (only an indication).
//
// Pure data, no DOM: js/ui/screens/home.js draws it, tests check it.

import { SKILL_BY_ID } from '../content/skills.js';
import { bandOf } from './tree-layout.js';

export const TRAIL = {
  width: 340, // the drawing, centred on the page
  swing: 74, // how far a stop goes to the side
  step: 112, // from one stop to the next
  mark: 40, // the height of a year line
  top: 78, // room above the first stop (its « Ici ! »)
  bottom: 56,
};

// The swing: centre, right, far right, right, centre, left, far left, left.
const SWING = [0, 0.6, 1, 0.6, 0, -0.6, -1, -0.6];

// → { stops: [{ id, x, y, side }], marks: [{ year, y }], height }
//   x, y: the centre of a stop; side: where its name goes ('left'|'right').
export function trailLayout(ids, { years = true, phase = 0 } = {}) {
  const T = TRAIL;
  const stops = [];
  const marks = [];
  let y = T.top;
  let band = null;
  ids.forEach((id, i) => {
    // A stop placed after a later one (it needs it) keeps the later year.
    const b = Math.max(band ?? 0, bandOf(SKILL_BY_ID[id].year));
    if (years && b !== band) {
      // The first year of the chapter is drawn too: it says where it starts.
      marks.push({ year: b, y: i ? y - T.step / 2 + T.mark / 2 : 20 });
      if (i) y += T.mark;
      band = b;
    }
    const k = SWING[(i + phase) % SWING.length];
    const x = T.width / 2 + k * T.swing;
    // The name goes to the side with more room.
    stops.push({ id, x, y: y + (years && i === 0 ? 30 : 0), side: k > 0 ? 'left' : 'right' });
    y += T.step;
  });
  if (years && stops.length) y += 30;
  return { stops, marks, height: y - T.step + T.bottom + 30 };
}

// The line through the stops: smooth curves, each going down.
export function trailPath(stops) {
  if (!stops.length) return '';
  let d = `M${stops[0].x},${stops[0].y}`;
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1];
    const b = stops[i];
    const m = (b.y - a.y) / 2;
    d += ` C${a.x},${a.y + m} ${b.x},${b.y - m} ${b.x},${b.y}`;
  }
  return d;
}
