// The map: a tree lying on its side (layout: js/engine/tree-layout.js).
// Time goes from left to right, one band per school year (5H … 11H,
// gymnase, CMS, BA1 … BA4). A unit is a horizontal lane; its skills stand
// in columns, each to the right of what it needs, and the lines between
// them are the hard requirements only. Lines inside a unit have its colour;
// a line coming from another unit is thin and grey, and lights up when the
// skill is opened. The map scrolls both ways inside its frame (drag with
// the mouse, two fingers or one on a phone); the strip of years above it
// jumps to a year, 📍 comes back to the current stop, 🔍 shows it all small.
//
// « Continuer » follows nextFocus (several branches in turn). The label of
// a unit opens it: pin the branch, « Test d'entrée du module », its years.
// A closed skill shows the prerequisite it waits for, and leads to it.

import { h, sheet, bubble } from '../dom.js';
import { UNITS, SKILLS, SKILL_BY_ID, YEARS, unitSkills } from '../../content/skills.js';
import {
  stars, isUnlocked, nextFocus, dueSkills, activeTraps, isDue, practiceSkill, missingPrereqs,
  activeBranches, pathState, pinBranch, isTester, isSolid, tiredLevel, isSatisfied,
} from '../../engine/learner.js';
import { DAY } from '../../engine/time.js';
import { currentStreak } from '../../engine/rewards.js';
import { topBar, bottomNav, starRow } from './common.js';
import { examsForUnit } from '../../engine/exam.js';
import { EXAM_BY_ID } from '../../content/uni/exams.js';
import { treeLayout, bandOf } from '../../engine/tree-layout.js';
import { mountAnim, hasScene } from '../anim.js';
import '../anim-scenes.js';
import '../typing-item.js';
import { t, tn } from '../../i18n.js';

const LEVEL_NAMES = ['', 'Découverte', 'Facile', 'Moyen', 'Difficile', 'Expert'];

// Short label for the strip of years: 9H, Gym, CMS, BA1.
const shortLabel = (y) => (y.label.length > 4 ? y.label.slice(0, 3) : y.label);

// The grid of the map, in pixels.
const CW = 112; // a column
const RH = 104; // a row
const TOP = 34; // the strip of year names
const NODE_Y = 50; // the centre of a stop in its row
const R = 28; // radius of a stop
const SVGNS = 'http://www.w3.org/2000/svg';
const xOf = (col) => col * CW + CW / 2 + 8;
const yOf = (row) => TOP + row * RH + NODE_Y;

// The line of a requirement, from the right of a stop to the left of the
// next. Neighbours are joined straight. A longer line runs flat in the free
// strip at the top of a row (above the stops, clear of the labels), then
// turns into its stop: lines stay horizontal, like on a metro map.
function edgePath(a, b) {
  const x1 = xOf(a.col) + R + 2; const y1 = yOf(a.row);
  const x2 = xOf(b.col) - R - 4; const y2 = yOf(b.row);
  if (b.col - a.col === 1) {
    if (a.row === b.row) return `M${x1},${y1} L${x2},${y2}`;
    const mx = (x1 + x2) / 2;
    return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
  }
  // The strip: the top of the target's row, or of the row under it when
  // the line comes from below.
  const c = TOP + (b.row < a.row ? b.row + 1 : b.row) * RH + 10;
  const k = 26;
  return `M${x1},${y1} C${x1 + k},${y1} ${x1 + k},${c} ${x1 + 2 * k},${c} L${x2 - 2 * k},${c} C${x2 - k},${c} ${x2 - k},${y2} ${x2},${y2}`;
}

export function homeScreen(root, _args, app) {
  const p = app.profile;
  const next = nextFocus(p);
  const active = new Set(activeBranches(p));
  const pinned = pathState(p).pinned;
  const due = dueSkills(p);
  const traps = activeTraps(p);
  const streak = currentStreak(p);
  const tester = isTester(p);
  const repairing = new Set(Object.values(p.skills).map((x) => x.repair).filter(Boolean));

  const nextSkill = next && SKILL_BY_ID[practiceSkill(p, next)];
  const main = h('main.home');

  // Call to action.
  const cta = h('div.cta',
    h('button.btn.primary.big', { onclick: () => app.go('lesson', { kind: next ? 'smart' : 'review' }) },
      next ? t('Continuer') : t('Réviser'),
      nextSkill ? h('small', practiceSkill(p, next) !== next ? t('On consolide : {title}', { title: nextSkill.title }) : nextSkill.title) : h('small', t('Tout est maîtrisé : on entretient !'))),
    due.length || traps.length
      ? h('button.btn.secondary', { onclick: () => app.go('lesson', { kind: 'review' }) }, due.length ? t('⏰ Réviser ({n})', { n: due.length }) : t('⏰ Réviser'))
      : null);

  // Step U4: a problem left halfway (profile.pending) can be resumed.
  if (p.pending?.item) {
    const s = SKILL_BY_ID[p.pending.item.skill];
    main.append(h('div.cta.resume',
      h('button.btn.secondary.big', { onclick: () => app.go('lesson', { kind: 'resume' }) },
        t('Reprendre le problème'), h('small', s ? s.title : ''))));
  }
  if (streak.atRisk && streak.count > 0) {
    main.append(bubble(tn(streak.count, 'Ta série de <b>{n} jour</b> t\'attend : une leçon aujourd\'hui pour la garder !', 'Ta série de <b>{n} jours</b> t\'attend : une leçon aujourd\'hui pour la garder !'), 'wow'));
  } else if (streak.lost) {
    main.append(bubble(t('Ta série de {n} jours s\'est arrêtée. On en recommence une ?', { n: streak.lost }), 'sad'));
  }
  main.append(cta);
  // Test mode (isTester): every skill opens; the colours still show the path.
  if (tester) main.append(h('p.note.tester-note', t('🐝 Mode test : tout l\'arbre est ouvert. Les étapes grises (🔓) sont celles que le parcours n\'aurait pas encore débloquées.')));
  // A mock exam under way (step U3): resume it.
  if (p.examRun && EXAM_BY_ID[p.examRun.exam.id]) {
    main.append(h('button.btn.secondary.wide.exam-resume', { onclick: () => app.go('exam', { id: p.examRun.exam.id }) }, t('📝 Reprendre l\'examen blanc : {title}', { title: EXAM_BY_ID[p.examRun.exam.id].title })));
  }

  const L = treeLayout();
  const node = (s) => {
    const st = p.skills[s.id];
    const unlocked = isUnlocked(p, s.id);
    const n = stars(st);
    const at = L.nodes[s.id];
    const classes = ['node'];
    const spoiled = !!st?.spoiledBy && !st.mastered;
    if (!unlocked) classes.push('locked');
    else if (st?.mastered) classes.push(isSolid(st) ? 'mastered.solid' : 'mastered');
    else if (spoiled) classes.push('spoiled');
    else if (n > 0) classes.push('started');
    if (s.id === next) classes.push('current');
    if (repairing.has(s.id)) classes.push('repair');
    // Trained enough today: the stop fades step by step, still open.
    const tired = tiredLevel(st);
    return h(`div.tree-node${tired ? `.tired-${tired}` : ''}`, { style: { left: `${xOf(at.col) - CW / 2}px`, top: `${yOf(at.row) - NODE_Y}px`, '--unit': UNIT_COLOR[s.unit] } },
      s.id === next ? h('div.node-tip', practiceSkill(p, next) !== next ? t('À consolider') : t('Ici !')) : null,
      h(`button.${classes.join('.')}`, { type: 'button', onclick: () => openNode(app, s.id), 'aria-label': s.title, 'data-skill': s.id },
        h('span.node-icon', unlocked ? s.icon : tester ? '🔓' : '🔒'),
        st && isDue(st) ? h('span.badge-due', '⏰') : null,
        spoiled ? h('span.badge-due', { title: t('À revoir') }, '🔁') : null,
        isSolid(st) && !isDue(st) ? h('span.badge-solid', { title: t('Ancré à long terme') }, '💎') : null,
        repairing.has(s.id) ? h('span.badge-repair', '🩹') : null,
        st?.repair ? h('span.badge-repair', '🧱') : null),
      starRow(n), h('div.node-label', s.title));
  };

  const width = L.cols * CW + 16;
  const height = TOP + L.rows * RH + 24;
  const canvas = h('div.tree', { style: { width: `${width}px`, height: `${height}px` } });
  // The bands of years, behind everything.
  for (const band of L.bands) {
    canvas.append(h(`div.band${band.year.id === p.year ? '.mine' : ''}#band-${String(band.year.id).replace('.', '-')}`, { 'data-year': band.year.id, style: { left: `${band.col0 * CW + 8}px`, width: `${band.cols * CW}px` } },
      h('div.band-head', h('b', band.year.label), h('small', band.year.age), band.year.id === p.year ? h('span.band-you', t('ta classe')) : null)));
  }
  // The lanes of the units, with their name (it follows the scrolling).
  for (const u of L.units) {
    const skills = unitSkills(u.unit.id);
    const done = skills.filter((s) => p.skills[s.id]?.mastered).length;
    canvas.append(h(`div.lane#unit-${u.unit.id}`, { 'data-unit': u.unit.id, style: { '--unit': u.unit.color, left: `${u.col0 * CW + 12}px`, width: `${(u.col1 - u.col0 + 1) * CW - 8}px`, top: `${TOP + u.y * RH + 3}px`, height: `${u.rows * RH - 6}px` } },
      h('button.lane-head', { type: 'button', onclick: () => openUnit(app, u.unit.id) },
        h('span.lane-title', u.unit.title),
        active.has(u.unit.id) ? h('small.unit-tag', t('en cours')) : null,
        pinned === u.unit.id ? h('small.unit-tag', '📌') : null,
        h('span.unit-count', `${done}/${skills.length} 👑`))));
  }
  // The lines: one path per hard requirement.
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('class', 'tree-edges');
  svg.setAttribute('width', width);
  svg.setAttribute('height', height);
  for (const e of L.edges) {
    const path = document.createElementNS(SVGNS, 'path');
    path.setAttribute('d', edgePath(L.nodes[e.from], L.nodes[e.to]));
    const ok = isSatisfied(p.skills[e.from]);
    path.setAttribute('class', `edge${e.cross ? ' cross' : ''}${ok ? ' done' : ''}`);
    path.setAttribute('data-from', e.from);
    path.setAttribute('data-to', e.to);
    if (!e.cross) path.style.setProperty('--unit', UNIT_COLOR[L.nodes[e.to].unit]);
    svg.append(path);
  }
  canvas.append(svg);
  for (const s of SKILLS) if (L.nodes[s.id]) canvas.append(node(s));
  const scroller = h('div.tree-scroll', { tabindex: 0 }, canvas);

  // The strip of years: tap a year to jump there.
  const rail = h('nav.year-rail', { 'aria-label': t('Aller à une année') });
  let zoom = 1;
  const marks = L.bands.map((band) => {
    const btn = h(`button.rail-year${band.year.id === p.year ? '.mine' : ''}`, { type: 'button', 'data-year': band.year.id, title: band.year.label, onclick: () => jump(band) }, shortLabel(band.year));
    rail.append(btn);
    return { band, b: btn };
  });
  const light = (year) => marks.forEach((m) => m.b.classList.toggle('active', m.band.year.id === year));
  // Instant: the map is long, a smooth scroll over it would be slow.
  const jump = (band) => {
    // The top of what the band holds, so that something shows.
    const rows = Object.values(L.nodes).filter((n) => n.band === band.year.id).map((n) => n.row);
    scroller.scrollTo({ left: band.col0 * CW * zoom, top: Math.max(0, (Math.min(...rows) * RH - 8) * zoom), behavior: 'instant' });
    light(band.year.id);
  };
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const x = scroller.scrollLeft / zoom + CW * 0.6;
      let cur = marks[0];
      for (const m of marks) if (m.band.col0 * CW <= x) cur = m;
      light(cur.band.year.id);
    });
  };
  scroller.addEventListener('scroll', onScroll, { passive: true });
  // Dragging with the mouse moves the map (touch screens scroll by themselves).
  let drag = null;
  scroller.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('button')) return;
    drag = { x: e.clientX, y: e.clientY, left: scroller.scrollLeft, top: scroller.scrollTop };
    scroller.setPointerCapture(e.pointerId);
    scroller.classList.add('dragging');
  });
  scroller.addEventListener('pointermove', (e) => { if (drag) scroller.scrollTo({ left: drag.left - (e.clientX - drag.x), top: drag.top - (e.clientY - drag.y), behavior: 'instant' }); });
  const stop = () => { drag = null; scroller.classList.remove('dragging'); };
  scroller.addEventListener('pointerup', stop);
  scroller.addEventListener('pointercancel', stop);

  // Where to continue, always in reach: 📍 goes back to the current stop.
  const toCurrent = () => {
    const el = scroller.querySelector('.node.current') || scroller.querySelector(`.band[data-year="${p.year}"]`);
    el?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
  };
  // 🔍: the whole map small, to see where the branches lead; again to come back.
  const zoomBtn = h('button.rail-tool', { type: 'button', title: t('Vue d\'ensemble'), 'aria-label': t('Vue d\'ensemble'), onclick: () => {
    zoom = zoom === 1 ? 0.45 : 1;
    canvas.style.zoom = zoom;
    scroller.classList.toggle('small', zoom !== 1);
    zoomBtn.textContent = zoom === 1 ? '🔍' : '🔎';
    toCurrent();
  } }, '🔍');
  rail.prepend(h('button.rail-tool.rail-here', { type: 'button', title: t('Où j\'en suis'), 'aria-label': t('Où j\'en suis'), onclick: toCurrent }, '📍'), zoomBtn);
  main.append(rail, scroller);

  root.append(topBar(app), main, bottomNav(app, 'home'));
  // Back on the map: straight to where the student goes on.
  toCurrent();
  onScroll();
}

const UNIT_COLOR = Object.fromEntries(UNITS.map((u) => [u.id, u.color]));

// The sheet of a unit: progress over all its years, pin, placement, its years.
function openUnit(app, unitId) {
  const p = app.profile;
  const u = UNITS.find((x) => x.id === unitId);
  const skills = unitSkills(unitId);
  const done = skills.filter((s) => p.skills[s.id]?.mastered).length;
  const pinned = pathState(p).pinned === unitId;
  const L = treeLayout();
  const years = [...new Set(skills.map((s) => L.nodes[s.id]?.band ?? bandOf(s.year)))].sort((a, b) => a - b);
  let close;
  // The first stop of the unit in that year.
  const goYear = (y) => {
    close();
    const first = skills.find((s) => L.nodes[s.id]?.band === y);
    document.querySelector(`[data-skill="${first?.id}"]`)?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
  };
  close = sheet(h('div.node-sheet', { style: { '--unit': u.color } },
    h('div.node-sheet-head', h('span.big-icon.unit-dot'), h('div', h('h3', u.title), h('p.muted', t('{done}/{total} étapes maîtrisées 👑', { done, total: skills.length })))),
    h('div.unit-years', years.map((y) => h('button.chip', { type: 'button', onclick: () => goYear(y) }, h('b', YEARS.find((x) => x.id === y).label)))),
    // An optional unit (the typing course) is not on the automatic path:
    // no pin, no entry test; its stops are opened from the map.
    u.optional ? h('p.note', t('Ce chapitre est facultatif : « Continuer » ne le propose jamais. Ouvre ses étapes ici, quand tu veux.')) : null,
    unitId === 'clavier' ? h('div.unit-tools',
      h('button.btn.small.secondary', { type: 'button', onclick: () => { close(); app.go('typing'); } }, t('⌨️ Mon clavier et la position des mains'))) : null,
    done < skills.length && !u.optional ? h('div.unit-tools',
      h('button.btn.small.secondary', { type: 'button', onclick: () => { close(); pinBranch(p, unitId); app.save(); app.go('home'); } }, pinned ? t('Désépingler') : t('📌 Épingler cette branche')),
      // The entry test: places the student in the module, and opens it
      // from anywhere on the map (it also asks what it needs from others).
      h('button.btn.small.secondary', { type: 'button', onclick: () => { close(); app.go('skim', { unit: unitId }); } }, t('🧪 Test d\'entrée du module'))) : null,
    examsForUnit(unitId).length ? h('div.unit-tools', examsForUnit(unitId).map((e) => h('button.btn.small.secondary', { type: 'button', onclick: () => { close(); app.go('exam', { id: e.id }); } }, t('📝 Examen blanc : {title}', { title: e.title })))) : null));
}

// How the memory of a mastered skill stands: due, next review, solid.
function memoryNote(st) {
  if (isDue(st)) return t('⏰ À réviser maintenant.');
  const days = Math.max(1, Math.round((st.due - Date.now()) / DAY));
  return isSolid(st)
    ? t('💎 Ancré à long terme : prochaine vérification dans {n} jours.', { n: days })
    : t('Prochaine révision dans {n} jours. Après quelques révisions réussies, il sera ancré à long terme 💎.', { n: days });
}

function openNode(app, id) {
  const p = app.profile;
  const s = SKILL_BY_ID[id];
  const st = p.skills[id];
  const unlocked = isUnlocked(p, id);
  const missing = missingPrereqs(p, id);
  const unit = UNITS.find((u) => u.id === s.unit);
  // The lines that lead to this stop light up while its sheet is open.
  const lines = [...document.querySelectorAll(`.tree-edges .edge[data-to="${id}"]`)];
  lines.forEach((l) => { l.classList.add('hl'); l.parentNode.append(l); });
  let film = null;
  // A missing prerequisite leads to its own stop on the map.
  const goTo = (q) => {
    close();
    document.querySelector(`[data-skill="${q}"]`)?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
    setTimeout(() => openNode(app, q), 250);
  };
  let close;
  const go = (args) => { close(); app.go('lesson', args); };
  // The explanation as a film, without starting a lesson.
  const filmBox = h('div.film-box');
  const filmBtn = hasScene(s.intro?.anim) ? h('button.btn.small.secondary.film-btn', { type: 'button', onclick: () => {
    film = mountAnim(s.intro.anim, { profile: p });
    if (film) { filmBtn.remove(); filmBox.append(film.el); }
  } }, t('🎬 Voir l\'explication en image')) : null;
  if (filmBtn) filmBox.append(filmBtn);
  close = sheet(h('div.node-sheet',
    h('div.node-sheet-head', h('span.big-icon', s.icon), h('div', h('h3', s.title), h('p.muted', s.desc))),
    st ? h('div.node-stats', starRow(stars(st)), h('span', t('Niveau {level}/5 · {name}', { level: st.level, name: t(LEVEL_NAMES[st.level]) })), h('span', t('{n} % maîtrisé', { n: Math.round(st.p * 100) }))) : null,
    st?.repair ? h('p.note', t('🧱 On consolide d\'abord : {title}.', { title: SKILL_BY_ID[st.repair].title })) : null,
    st?.testedOut && !st.attempts ? h('p.note', t('✔ Validé par le test rapide. Une révision le confirmera.')) : null,
    st?.spoiledBy && !st.mastered && SKILL_BY_ID[st.spoiledBy] ? h('p.note', t('🔁 À revoir : une erreur dans « {from} » vient de ce chapitre.', { from: SKILL_BY_ID[st.spoiledBy].title })) : null,
    st?.mastered ? h('p.note', memoryNote(st)) : null,
    tiredLevel(st) ? h('p.note.tired-note', t('🌙 Assez pour aujourd\'hui sur cette étape : ta mémoire travaille aussi pendant la nuit. Change de sujet, ou continue si tu veux.')) : null,
    filmBtn ? filmBox : null,
    unlocked || isTester(p)
      ? h('button.btn.primary.wide', { onclick: () => go({ kind: 'skill', skill: id }) }, st?.mastered ? t('S\'entraîner encore') : t('S\'entraîner'))
      : null,
    unlocked ? null
      : h('div.note', h('p', isTester(p) ? t('🔓 Mode test. Le parcours demanderait d\'abord :') : t('🔒 Il faut d\'abord :')), h('div.missing-list', missing.map((q) => h('button.btn.small.secondary', { type: 'button', onclick: () => goTo(q) }, `${SKILL_BY_ID[q].icon} ${SKILL_BY_ID[q].title}`))),
        // Or prove it: the module's entry test opens it if the student knows enough.
        unit.optional ? null : h('p.muted.small', t('Tu connais déjà tout ça ? Fais le test d\'entrée :')),
        unit.optional ? null : h('button.btn.small.primary', { type: 'button', onclick: () => { close(); app.go('skim', { unit: s.unit }); } }, t('🧪 Test d\'entrée : {unit}', { unit: unit.title })))),
  { onClose: () => { film?.destroy(); lines.forEach((l) => l.classList.remove('hl')); } });
}
