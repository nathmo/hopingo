// The home screen, in two levels, so that it stays easy to read:
//
// 1. The topics (js/content/topics.js): a few big cards. « Continuer » on
//    top, and the card where it leads says « Ici ».
// 2. A topic: its chapters one under the other. Each chapter is a trail of
//    stops going down and swinging gently (js/engine/trail.js): the line can
//    never cross itself. A chapter all done, or not open yet, is folded into
//    one bar; a tap unfolds it. The school year is only a thin dashed line
//    between two stops, and only in the topics that follow the school.
//
// The stop to do next bounces with « Ici ! » and the page opens on it.
// The name of a chapter opens its sheet: pin, entry test, its years.
// A closed stop shows the prerequisite it waits for, and leads to it (in
// another topic if need be).

import { h, sheet, bubble, html } from '../dom.js';
import { UNITS, SKILL_BY_ID, YEARS, unitSkills } from '../../content/skills.js';
import {
  stars, isUnlocked, nextFocus, dueSkills, activeTraps, isDue, practiceSkill, missingPrereqs,
  activeBranches, pathState, pinBranch, isTester, isSolid, tiredLevel, isSatisfied,
} from '../../engine/learner.js';
import { DAY } from '../../engine/time.js';
import { currentStreak } from '../../engine/rewards.js';
import { setFocusTopic } from '../../engine/focus.js';
import { topBar, bottomNav, starRow } from './common.js';
import { examsForUnit } from '../../engine/exam.js';
import { EXAM_BY_ID } from '../../content/uni/exams.js';
import { bandOf } from '../../engine/tree-layout.js';
import { TOPICS, TOPIC_BY_ID, topicOf, topicSections, topicSkills } from '../../content/topics.js';
import { TRAIL, trailLayout, trailPath } from '../../engine/trail.js';
import { mountAnim, hasScene } from '../anim.js';
import '../anim-scenes.js';
import '../typing-item.js';
import { t, tn } from '../../i18n.js';
import { LAYOUTS, landmarksOf } from '../../typing/layouts.js';
import { typingState } from './typing.js';

const LEVEL_NAMES = ['', 'Découverte', 'Facile', 'Moyen', 'Difficile', 'Expert'];
const SVGNS = 'http://www.w3.org/2000/svg';
const yearOf = (id) => YEARS.find((y) => y.id === id);

// The stop to point at in a topic: where « Continuer » goes if it is here,
// otherwise the first open stop not mastered yet, in the order of the page.
function topicTarget(p, topicId, next) {
  if (next && topicOf(next) === topicId) return next;
  return topicSkills(topicId).find((id) => isUnlocked(p, id) && !p.skills[id]?.mastered) || null;
}

export function homeScreen(root, args, app) {
  // Back from a lesson: to the topic it was started from.
  const topic = args.topic !== undefined ? args.topic : app.topic;
  app.topic = topic && TOPIC_BY_ID[topic] ? topic : null;
  if (app.topic) return topicScreen(root, app.topic, args, app);
  return topicsMenu(root, app);
}

// The part common to both levels: resume, streak, test mode, exam.
function banners(p, app) {
  const out = [];
  const streak = currentStreak(p);
  // Step U4: a problem left halfway (profile.pending) can be resumed.
  if (p.pending?.item) {
    const s = SKILL_BY_ID[p.pending.item.skill];
    out.push(h('div.cta.resume',
      h('button.btn.secondary.big', { onclick: () => app.go('lesson', { kind: 'resume' }) },
        t('Reprendre le problème'), h('small', s ? s.title : ''))));
  }
  if (streak.atRisk && streak.count > 0) {
    out.push(bubble(tn(streak.count, 'Ta série de <b>{n} jour</b> t\'attend : une leçon aujourd\'hui pour la garder !', 'Ta série de <b>{n} jours</b> t\'attend : une leçon aujourd\'hui pour la garder !'), 'wow'));
  } else if (streak.lost) {
    out.push(bubble(t('Ta série de {n} jours s\'est arrêtée. On en recommence une ?', { n: streak.lost }), 'sad'));
  }
  return out;
}

function extras(p, app) {
  const out = [];
  // Test mode (isTester): every skill opens; the colours still show the path.
  if (isTester(p)) out.push(h('p.note.tester-note', t('🐝 Mode test : tout l\'arbre est ouvert. Les étapes grises (🔓) sont celles que le parcours n\'aurait pas encore débloquées.')));
  // A mock exam under way (step U3): resume it.
  if (p.examRun && EXAM_BY_ID[p.examRun.exam.id]) {
    out.push(h('button.btn.secondary.wide.exam-resume', { onclick: () => app.go('exam', { id: p.examRun.exam.id }) }, t('📝 Reprendre l\'examen blanc : {title}', { title: EXAM_BY_ID[p.examRun.exam.id].title })));
  }
  return out;
}

// ---------- level 1: the topics ----------

function topicsMenu(root, app) {
  const p = app.profile;
  const next = nextFocus(p);
  const due = dueSkills(p);
  const traps = activeTraps(p);
  const nextSkill = next && SKILL_BY_ID[practiceSkill(p, next)];
  const nextTopic = next && topicOf(next);
  const main = h('main.home.topics-home');
  main.append(...banners(p, app));
  main.append(h('div.cta',
    h('button.btn.primary.big', { onclick: () => app.go('lesson', { kind: next ? 'smart' : 'review' }) },
      next ? t('Continuer') : t('Réviser'),
      nextSkill ? h('small', practiceSkill(p, next) !== next ? t('On consolide : {title}', { title: nextSkill.title }) : nextSkill.title) : h('small', t('Tout est maîtrisé : on entretient !'))),
    due.length || traps.length
      ? h('button.btn.secondary', { onclick: () => app.go('lesson', { kind: 'review' }) }, due.length ? t('⏰ Réviser ({n})', { n: due.length }) : t('⏰ Réviser'))
      : null));
  main.append(...extras(p, app));
  main.append(h('h2.topics-title', t('Choisis un thème')));
  const grid = h('div.topic-grid');
  for (const x of TOPICS) {
    const ids = topicSkills(x.id);
    if (!ids.length) continue;
    const done = ids.filter((id) => p.skills[id]?.mastered).length;
    const open = ids.some((id) => isUnlocked(p, id));
    const here = x.id === nextTopic;
    const first = Math.min(...ids.map((id) => bandOf(SKILL_BY_ID[id].year)));
    grid.append(h(`button.topic-card${here ? '.here' : ''}${open || isTester(p) ? '' : '.closed'}`, {
      type: 'button', style: { '--unit': x.color }, 'data-topic': x.id,
      onclick: () => app.go('home', { topic: x.id }),
    },
    here ? h('span.topic-here', t('▶ Ici')) : null,
    h('span.topic-icon', x.icon),
    h('span.topic-name', t(x.title)),
    h('span.topic-desc', t(x.desc)),
    h('span.topic-bar', h('span', { style: { width: `${Math.round((100 * done) / ids.length)}%` } })),
    h('span.topic-count', `${done}/${ids.length} 👑`, x.years ? h('small', ` · ${t('dès {y}', { y: yearOf(first).label })}`) : null)));
  }
  main.append(grid);
  root.append(topBar(app), main, bottomNav(app, 'home'));
}

// The keyboard the typing course teaches: chosen on top of its topic, with
// how to recognise each one (top row, key right of L).
function keyboardPicker(p, app) {
  const st = typingState(p);
  return h('div.kb-picker',
    h('h3', t('⌨️ Quel clavier veux-tu apprendre ?')),
    h('div.kb-choices', Object.entries(LAYOUTS).map(([id, L]) => {
      const m = landmarksOf(id);
      return h(`button.kb-choice${st.layout === id ? '.selected' : ''}`, {
        type: 'button', 'data-layout': id,
        onclick: () => { st.layout = id; st.chosen = true; app.save(); app.go('home', { topic: 'clavier', noSheet: true }); },
      },
      h('b', t(L.label)),
      h('small', html(t('en haut : {a} · après L : {b}', { a: `<kbd>${m.top.toUpperCase()}</kbd>`, b: `<kbd>${m.afterL}</kbd>` }))));
    })),
    h('button.btn.ghost.small', { type: 'button', onclick: () => app.go('typing') }, t('🖐 Placer ses mains')));
}

// ---------- level 2: a topic ----------

// A skill description with a formula (physics: F('E = U I t')) carries its
// HTML; other descriptions are plain text, with « < » meaning less than.
const richText = (s) => (/<span class="m[\s"]/.test(s || '') ? html(s) : s);

function topicScreen(root, topicId, args, app) {
  const p = app.profile;
  // Opening a topic makes it the one worked on (the chip of the top bar).
  if (p.focusTopic !== topicId) { setFocusTopic(p, topicId); app.save(); }
  const x = TOPIC_BY_ID[topicId];
  const next = nextFocus(p);
  const target = topicTarget(p, topicId, next);
  const tester = isTester(p);
  const active = new Set(activeBranches(p));
  const pinned = pathState(p).pinned;
  const repairing = new Set(Object.values(p.skills).map((s) => s.repair).filter(Boolean));
  const mine = bandOf(p.year);
  const main = h('main.home.topic-page', { style: { '--unit': x.color } });

  main.append(h('div.topic-head',
    h('button.btn.ghost.small.topic-back', { type: 'button', onclick: () => app.go('home', { topic: null }) }, t('← Thèmes')),
    h('h2', h('span', x.icon), ' ', t(x.title))));
  main.append(...banners(p, app));
  // « Continuer » here goes on in this topic.
  const ts = target && SKILL_BY_ID[target];
  main.append(h('div.cta',
    ts ? h('button.btn.primary.big', { onclick: () => app.go('lesson', target === next ? { kind: 'smart' } : { kind: 'skill', skill: target }) },
      t('Continuer'), h('small', `${ts.icon} ${ts.title}`))
      : h('p.note', t('Tout ce thème est maîtrisé 👑 ou attend un autre thème.'))));
  main.append(...extras(p, app));
  if (topicId === 'clavier') main.append(keyboardPicker(p, app));

  const node = (id, at) => {
    const s = SKILL_BY_ID[id];
    const st = p.skills[id];
    const unlocked = isUnlocked(p, id);
    const n = stars(st);
    const classes = ['node'];
    const spoiled = !!st?.spoiledBy && !st.mastered;
    if (!unlocked) classes.push('locked');
    else if (st?.mastered) classes.push(isSolid(st) ? 'mastered.solid' : 'mastered');
    else if (spoiled) classes.push('spoiled');
    else if (n > 0) classes.push('started');
    if (id === target) classes.push('current');
    if (repairing.has(id)) classes.push('repair');
    const tired = tiredLevel(st);
    return h(`div.trail-stop${tired ? `.tired-${tired}` : ''}`, { style: { left: `${at.x}px`, top: `${at.y}px`, '--unit': UNIT_COLOR[s.unit] } },
      id === target ? h('div.node-tip', id === next && practiceSkill(p, next) !== next ? t('À consolider') : t('Ici !')) : null,
      h(`button.${classes.join('.')}`, { type: 'button', onclick: () => openNode(app, id), 'aria-label': s.title, 'data-skill': id },
        h('span.node-icon', unlocked ? s.icon : tester ? '🔓' : '🔒'),
        st && isDue(st) ? h('span.badge-due', '⏰') : null,
        spoiled ? h('span.badge-due', { title: t('À revoir') }, '🔁') : null,
        isSolid(st) && !isDue(st) ? h('span.badge-solid', { title: t('Ancré à long terme') }, '💎') : null,
        repairing.has(id) ? h('span.badge-repair', '🩹') : null,
        st?.repair ? h('span.badge-repair', '🧱') : null),
      starRow(n),
      h(`div.trail-label.${at.side}`, s.title));
  };

  // One chapter: its bar, and its trail when unfolded.
  const expanders = {};
  let phase = 0;
  for (const sec of topicSections(topicId)) {
    const u = sec.unit;
    const ids = sec.skills;
    const done = ids.filter((id) => p.skills[id]?.mastered).length;
    const open = ids.some((id) => isUnlocked(p, id) && !p.skills[id]?.mastered);
    const hasTarget = ids.includes(target);
    const allDone = done === ids.length;
    const years = x.years ? [...new Set(ids.map((id) => bandOf(SKILL_BY_ID[id].year)))] : [];
    const span = years.length ? (years.length > 1 ? `${yearOf(years[0]).label} → ${yearOf(years.at(-1)).label}` : yearOf(years[0]).label) : '';
    const state = allDone ? '👑' : open || tester ? '▶' : '🔒';
    const body = h('div.trail-box');
    const myPhase = phase;
    phase += ids.length;
    let drawn = false;
    const draw = () => {
      if (drawn) return;
      drawn = true;
      const L = trailLayout(ids, { years: x.years, phase: myPhase });
      const box = h('div.trail', { style: { width: `${TRAIL.width}px`, height: `${L.height}px`, '--unit': u.color } });
      for (const m of L.marks) {
        const y = yearOf(m.year);
        box.append(h(`div.trail-year${m.year === mine ? '.mine' : ''}`, { style: { top: `${m.y}px` } },
          h('span', h('b', y.label), ` · ${y.age}`, m.year === mine ? h('em', ` · ${t('ta classe')}`) : null)));
      }
      const svg = document.createElementNS(SVGNS, 'svg');
      svg.setAttribute('class', 'trail-line');
      svg.setAttribute('width', TRAIL.width);
      svg.setAttribute('height', L.height);
      // The whole way in grey, then the part already walked in colour.
      const way = document.createElementNS(SVGNS, 'path');
      way.setAttribute('d', trailPath(L.stops));
      way.setAttribute('class', 'trail-way');
      svg.append(way);
      for (let i = 1; i < L.stops.length; i++) {
        if (!isSatisfied(p.skills[L.stops[i - 1].id])) continue;
        const seg = document.createElementNS(SVGNS, 'path');
        seg.setAttribute('d', trailPath([L.stops[i - 1], L.stops[i]]));
        seg.setAttribute('class', 'trail-walked');
        svg.append(seg);
      }
      box.append(svg);
      for (const at of L.stops) box.append(node(at.id, at));
      body.append(box);
    };
    const fold = h('button.trail-fold', { type: 'button' });
    const section = h(`section.chapter${allDone ? '.done' : ''}${state === '🔒' ? '.closed' : ''}${state === '▶' ? '.open' : ''}`, { id: `unit-${u.id}`, 'data-unit': u.id, style: { '--unit': u.color } },
      h('div.chapter-head',
        h('button.chapter-name', { type: 'button', onclick: () => openUnit(app, u.id) },
          h('span.chapter-title', u.title),
          active.has(u.id) ? h('small.unit-tag', t('en cours')) : null,
          pinned === u.id ? h('small.unit-tag', '📌') : null),
        h('span.chapter-count', `${state ? `${state} ` : ''}${done}/${ids.length}`, span ? h('small', ` · ${span}`) : null),
        fold),
      body);
    // Unfolded: only the chapter of the stop to do, and a branch in progress
    // (« Continuer » takes several in turn). The rest is one bar each.
    let shown = hasTarget || (active.has(u.id) && open);
    const show = (on) => {
      shown = on;
      if (on) draw();
      body.hidden = !on;
      fold.textContent = on ? t('Replier ▴') : t('Voir ▾');
      section.classList.toggle('folded', !on);
    };
    fold.onclick = () => show(!shown);
    expanders[u.id] = () => show(true);
    show(shown);
    main.append(section);
  }
  app.expandUnit = (unitId) => expanders[unitId]?.();

  root.append(topBar(app), main, bottomNav(app, 'home'));
  // The page opens on the stop to do (or on the one asked for).
  const focus = args.focus;
  setTimeout(() => {
    if (focus) {
      expanders[SKILL_BY_ID[focus]?.unit]?.();
      const el = main.querySelector(`[data-skill="${focus}"]`);
      el?.scrollIntoView({ block: 'center', behavior: 'instant' });
      if (el && !args.noSheet) openNode(app, focus);
    } else main.querySelector('.node.current')?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, 0);
}

const UNIT_COLOR = Object.fromEntries(UNITS.map((u) => [u.id, u.color]));

// The sheet of a unit: progress over all its years, pin, placement, its years.
function openUnit(app, unitId) {
  const p = app.profile;
  const u = UNITS.find((x) => x.id === unitId);
  const skills = unitSkills(unitId);
  const done = skills.filter((s) => p.skills[s.id]?.mastered).length;
  const pinned = pathState(p).pinned === unitId;
  // The years only where the topic follows the school (not Python, physics).
  const years = TOPIC_BY_ID[topicOf(skills[0].id)]?.years ? [...new Set(skills.map((s) => bandOf(s.year)))].sort((a, b) => a - b) : [];
  let close;
  // The first stop of the unit in that year.
  const goYear = (y) => {
    close();
    app.expandUnit?.(unitId);
    const first = skills.find((s) => bandOf(s.year) === y);
    document.querySelector(`[data-skill="${first?.id}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  close = sheet(h('div.node-sheet', { style: { '--unit': u.color } },
    h('div.node-sheet-head', h('span.big-icon.unit-dot'), h('div', h('h3', u.title), h('p.muted', t('{done}/{total} étapes maîtrisées 👑', { done, total: skills.length })))),
    years.length ? h('div.unit-years', years.map((y) => h('button.chip', { type: 'button', onclick: () => goYear(y) }, h('b', YEARS.find((x) => x.id === y).label)))) : null,
    // An optional unit (the typing course) is not on the automatic path:
    // no pin, no entry test; its stops are opened from the map.
    u.optional ? h('p.note', t('Ce chapitre est facultatif : « Continuer » ne le propose jamais. Ouvre ses étapes ici, quand tu veux.')) : null,
    unitId === 'clavier' ? h('div.unit-tools',
      h('button.btn.small.secondary', { type: 'button', onclick: () => { close(); app.go('typing'); } }, t('⌨️ Mon clavier et la position des mains'))) : null,
    done < skills.length && !u.optional ? h('div.unit-tools',
      h('button.btn.small.secondary', { type: 'button', onclick: () => { close(); pinBranch(p, unitId); app.save(); app.go('home', { topic: app.topic, noSheet: true }); } }, pinned ? t('Désépingler') : t('📌 Épingler cette branche')),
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
  let film = null;
  // A missing prerequisite leads to its own stop, in its own topic if need be.
  const goTo = (q) => {
    close();
    if (topicOf(q) !== app.topic) { app.go('home', { topic: topicOf(q), focus: q }); return; }
    app.expandUnit?.(SKILL_BY_ID[q].unit);
    document.querySelector(`[data-skill="${q}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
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
    h('div.node-sheet-head', h('span.big-icon', s.icon), h('div', h('h3', s.title), h('p.muted', richText(s.desc)))),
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
  { onClose: () => { film?.destroy(); } });
}
