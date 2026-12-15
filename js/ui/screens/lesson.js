// The lesson player: one question at a time, check, feedback, continue.

import { h, html, add, play, mascot, confirmBox } from '../dom.js';
import { mountExercise, M } from '../exercises.js';
import { figure } from '../figures.js';
import { Lesson } from '../../engine/session.js';
import { finishLesson, xpToday } from '../../engine/rewards.js';
import { makeRng } from '../../content/random.js';
import { SKILL_BY_ID } from '../../content/skills.js';
import { RULE_BY_ID } from '../../math/malrules.js';
import { solve } from '../../math/solver.js';
import { parse, print } from '../../math/expr.js';
import { parse as parseCas } from '../../cas/parse.js';
import { toMathML } from '../../cas/mathml.js';
import { starRow } from './common.js';
import { idleDelay } from '../../engine/idle.js';
import { mountAnim, hasScene } from '../anim.js';
import { animForItem } from '../anim-scenes.js';
import { t, tn } from '../../i18n.js';

const PRAISE = [t('Bravo !'), t('Excellent !'), t('Parfait !'), t('Bien joué !'), t('Super !'), t('Exact !')];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function eventNotes(events) {
  const notes = [];
  for (const e of events) {
    const s = SKILL_BY_ID[e.skill]?.title;
    if (e.type === 'levelUp') notes.push(t('⬆️ {skill} : niveau {level}', { skill: s, level: e.level }));
    if (e.type === 'levelDown') notes.push(t('⬇️ {skill} : on revient au niveau {level}', { skill: s, level: e.level }));
    if (e.type === 'mastered') notes.push(t('👑 {skill} maîtrisé !', { skill: s }));
    if (e.type === 'repair') notes.push(t('🧱 On consolide d\'abord : {skill}', { skill: SKILL_BY_ID[e.target].title }));
    if (e.type === 'repairDone') notes.push(t('✅ {skill} consolidé, on reprend !', { skill: SKILL_BY_ID[e.target].title }));
    if (e.type === 'trapNew') notes.push(t('🪤 Nouveau piège repéré : {trap}', { trap: RULE_BY_ID[e.rule].name }));
    if (e.type === 'trapCleared') notes.push(t('🎉 Piège déjoué : {trap}', { trap: RULE_BY_ID[e.rule].name }));
    if (e.type === 'spoiled') notes.push(t('🔁 {skill} : cette erreur vient de là, on le révise.', { skill: SKILL_BY_ID[e.skill].title }));
    if (e.type === 'skipAhead') notes.push(t('⏩ Tu maîtrises déjà : on passe à {skill}', { skill: s }));
  }
  return notes;
}

export function lessonScreen(root, args, app) {
  const p = app.profile;
  const lesson = new Lesson(p, args, makeRng());
  const bar = h('div.progress', h('div.progress-fill'));
  const combo = h('div.combo');
  const top = h('header.lesson-top',
    h('button.close', { onclick: quit, 'aria-label': t('Quitter') }, '✕'), bar, combo);
  const body = h('main.lesson-body');
  const foot = h('footer.lesson-foot');
  const panel = h('div.feedback');
  root.append(top, body, foot, panel);

  let item = null;
  let ctrl = null;
  let t0 = 0;
  let checkBtn = null;
  let phase = 'answer'; // answer | feedback
  // A mistake's correction must stay on screen until this time. Based on the
  // clock, not only on a timer: browsers slow timers down in background tabs.
  let holdUntil = 0;
  let canContinue = true;
  const mayContinue = () => canContinue && Date.now() >= holdUntil;
  // Animated explanations on screen (js/ui/anim.js), stopped when the question changes.
  let films = [];
  const film = (spec) => {
    const a = mountAnim(spec, { profile: p });
    if (a) films.push(a);
    return a?.el ?? null;
  };
  const stopFilms = () => { films.forEach((a) => a.destroy()); films = []; };
  // A film behind a button: « 🎬 Voir en image ».
  const filmButton = (spec, label = t('🎬 Voir en image')) => {
    if (!hasScene(spec)) return null;
    const box = h('div.film-box');
    const btn = h('button.btn.small.secondary.film-btn', { type: 'button', onclick: () => { const el = film(spec); if (el) { btn.remove(); box.append(el); el.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); } } }, label);
    box.append(btn);
    return box;
  };

  async function quit() {
    if (lesson.done === 0 || await confirmBox(t('Quitter la leçon ? Tes réponses comptent, mais tu ne gagnes pas les XP de fin.'), t('Quitter'))) {
      app.save();
      app.go('home');
    }
  }

  function setProgress() {
    bar.firstChild.style.width = `${Math.round(lesson.progress * 100)}%`;
    combo.textContent = lesson.combo >= 3 ? `🔥 ${lesson.combo}` : '';
  }

  function next() {
    phase = 'answer';
    stopFilms();
    panel.className = 'feedback';
    panel.innerHTML = '';
    item = lesson.next();
    setProgress();
    if (!item) return done();
    body.innerHTML = '';
    foot.innerHTML = '';
    window.__hopingoItem = item; // debug hook for automated checks
    if (item.type === 'intro') return showIntro();
    if (item.retry) body.append(h('div.retry-tag', t('↻ On réessaie')));
    if (item.trap) body.append(h('div.retry-tag.trap', t('🪤 Attention au piège : {trap}', { trap: RULE_BY_ID[item.trap].name })));
    if (item.introTry) body.append(h('div.retry-tag.try', t('À toi !')));
    const ctx = {
      ready: (ok) => { if (checkBtn) checkBtn.disabled = !ok; },
      submit: () => check(),
      complete: (outcome) => outcomeShown(outcome),
      // Step U4: a problem (or a long lines item) saves itself after each
      // action, to be resumed from the home screen (profile.pending).
      save: (pending) => { p.pending = { ...pending, lessonKind: args.kind || 'smart' }; app.save(); },
    };
    ctrl = mountExercise(item, ctx);
    body.append(ctrl.el);
    if (ctrl.footer) foot.append(ctrl.footer);
    if (!ctrl.ownFlow) {
      checkBtn = h('button.btn.primary.wide', { disabled: true, onclick: check }, t('Vérifier'));
      foot.append(checkBtn);
    } else checkBtn = null;
    t0 = performance.now();
    idle.start(item, ctrl);
  }

  // Doing nothing for a while (30 s on a simple question, longer on a long
  // one) brings a nudge: the exercise's own next move when it has one
  // (ctrl.idleHint), else the method of the skill. A nudge does not count
  // as a hint; a second one comes after twice the time.
  const idle = (() => {
    let timer = null;
    let shown = 0;
    let cur = null;
    const stop = () => { clearTimeout(timer); timer = null; };
    const arm = () => {
      stop();
      if (!cur || phase !== 'answer' || shown >= 2) return;
      timer = setTimeout(fire, idleDelay(cur.item) * 1000 * (shown + 1));
    };
    const fire = () => {
      if (!cur || phase !== 'answer' || item !== cur.item) return;
      shown += 1;
      let done = false;
      try { done = !!cur.ctrl.idleHint?.(); } catch { done = false; }
      if (!done) showMethod(cur.item);
      play('tap');
      arm();
    };
    const poke = () => { if (cur && timer) arm(); };
    root.addEventListener('pointerdown', poke, true);
    return {
      start(it, c) { cur = { item: it, ctrl: c }; shown = 0; body.querySelector('.idle-help')?.remove(); arm(); },
      poke,
      stop() { stop(); cur = null; },
    };
  })();

  // The method of the skill, folded under the question.
  function showMethod(it) {
    const def = SKILL_BY_ID[it.skill];
    if (!def?.intro?.rule || body.querySelector('.idle-help')) return;
    const box = h('div.idle-help',
      h('div.idle-head', mascot('think', 40), h('b', t('Besoin d\'un coup de pouce ? Voici la méthode :'))),
      h('div.intro-rule', html(def.intro.rule)),
      it.hint ? h('p', html(it.hint)) : null,
      // The film of this question's own numbers, else the one of the skill.
      filmButton(animForItem(it) || def.intro.anim));
    body.append(box);
    box.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }

  function showIntro() {
    const def = item.def;
    const card = h('div.intro-card',
      h('div.intro-head', mascot('happy', 64), h('div', h('small', t('Nouvelle notion')), h('h2', def.title))),
      h('div.intro-rule', html(def.intro.rule)),
      // The idea as a short film, in steps (several ways of seeing it).
      def.intro.anim ? film(def.intro.anim) : null,
      def.intro.figure ? figure(def.intro.figure) : null);
    if (def.intro.example) {
      card.append(h('div.intro-example', def.intro.example.map((e) => h('div.sol-line', html(M(e.math)), h('span.sol-note', e.note)))));
    }
    if (def.intro.lines) {
      // A worked example of the university units: one line per step.
      card.append(h('div.intro-example', def.intro.lines.map((l, i) => h('div.sol-line',
        i && !l.noEq ? h('span.eq', '=') : null, html(l.html ?? toMathML(parseCas(l.cas))), h('span.sol-note', l.note)))));
    }
    if (def.intro.solve) {
      const lines = solve(parse(def.intro.solve), def.intro.solveOpts);
      card.append(h('div.intro-example',
        h('div.sol-line', html(M(def.intro.solve))),
        lines.map((l) => h('div.sol-line', h('span.eq', '='), html(M(print(l.node))), h('span.sol-note', l.label)))));
    }
    body.append(card);
    foot.append(h('button.btn.primary.wide', { onclick: () => { lesson.answer(item, {}); next(); } }, t('À toi !')));
    phase = 'intro';
  }

  function check() {
    if (phase !== 'answer' || !ctrl || ctrl.ownFlow) return;
    const outcome = ctrl.check();
    if (!outcome) return;
    if (outcome.stayOpen) {
      flashMessage(outcome.message);
      return;
    }
    outcomeShown(outcome);
  }

  function flashMessage(msg) {
    let m = body.querySelector('.inline-msg');
    if (!m) { m = h('div.inline-msg'); body.append(m); }
    m.textContent = msg;
    m.classList.remove('pop');
    void m.offsetWidth;
    m.classList.add('pop');
  }

  function outcomeShown(outcome) {
    if (phase !== 'answer') return;
    phase = 'feedback';
    idle.stop();
    const rtSec = (performance.now() - t0) / 1000;
    const res = lesson.answer(item, {
      correct: outcome.correct, rtSec, rules: outcome.rules || [], ambiguous: outcome.ambiguous || 1, ops: outcome.ops,
      hintsUsed: outcome.hintsUsed || 0, subgoals: outcome.subgoals || [], solo: !!outcome.solo,
      corrected: !!outcome.corrected, untimed: !!outcome.untimed,
    });
    app.save();
    setProgress();
    play(outcome.correct ? 'good' : 'bad');
    if (res.events.some((e) => e.type === 'levelUp' || e.type === 'mastered')) setTimeout(() => play('level'), 300);
    const notes = eventNotes(res.events);
    const wrong = !outcome.correct;
    // Right after correcting a wrong line alone: green, with the theory.
    const corrected = !wrong && !!outcome.corrected;
    // Fast series: a right fact moves straight on, no panel to dismiss.
    // Events (level up…) are still shown in the end-of-lesson summary.
    // A fact written in steps shows its panel, as a worked item.
    if (!wrong && item.type === 'fact' && !outcome.untimed && !corrected) {
      canContinue = false;
      body.classList.add('flash-good');
      setTimeout(() => { body.classList.remove('flash-good'); canContinue = true; next(); }, 350);
      return;
    }
    panel.className = `feedback show ${wrong ? 'bad big' : corrected ? 'good big' : 'good'}`;
    panel.innerHTML = '';
    panel.scrollTop = 0;
    const cont = h(`button.btn.wide.${wrong ? 'danger' : 'success'}`, { onclick: () => { if (mayContinue()) next(); } }, t('Continuer'));
    add(panel,
      h('div.fb-head',
        h('span.fb-icon', wrong ? '✖' : '✔'),
        h('h3', wrong ? (outcome.softWrong ? t('Avec un coup de pouce') : t('Pas tout à fait')) : corrected ? t('Réussi, après correction') : pick(PRAISE)),
        res.xp ? h('span.fb-xp', `+${res.xp} XP`) : null),
      corrected ? h('p.fb-corrected', t('Tu as trouvé ton erreur et tu l\'as corrigée : bravo ! Voici la règle, pour la prochaine fois.')) : null,
      wrong && outcome.answerHtml ? h('div.fb-answer', h('small', t('Bonne réponse')), html(outcome.answerHtml)) : null,
      (wrong || corrected) && outcome.explainHtml ? h('div.fb-explain', html(outcome.explainHtml)) : null,
      // A mistake can be seen again as a film, with the question's numbers.
      wrong || corrected ? filmButton(animForItem(item) || SKILL_BY_ID[item.skill]?.intro?.anim, animForItem(item) ? t('🎬 Voir ce calcul en image') : t('🎬 Revoir l\'explication en image')) : null,
      notes.length ? h('ul.fb-notes', notes.map((n) => h('li', n))) : null,
      cont);
    foot.querySelectorAll('button').forEach((b) => { if (b !== checkBtn) b.disabled = true; });
    if (checkBtn) checkBtn.style.visibility = 'hidden';
    // A typing drill has nothing to read: Continue at once.
    if (wrong && item.type !== 'typing') holdCorrection(cont);
    else { canContinue = true; holdUntil = 0; cont.focus({ preventScroll: true }); }
  }

  // After a mistake, the correction stays on screen long enough to be read:
  // the button fills up and only works once full.
  function holdCorrection(cont) {
    const words = panel.textContent.trim().split(/\s+/).length;
    const ms = Math.min(10000, Math.max(3500, 2000 + words * 200));
    canContinue = true;
    holdUntil = Date.now() + ms;
    cont.setAttribute('aria-disabled', 'true');
    cont.classList.add('waiting');
    cont.style.setProperty('--wait', `${ms}ms`);
    cont.textContent = t('Lis la correction…');
    const release = () => {
      if (!cont.isConnected || !cont.classList.contains('waiting')) return;
      if (Date.now() < holdUntil) { setTimeout(release, holdUntil - Date.now() + 20); return; }
      cont.removeAttribute('aria-disabled');
      cont.classList.remove('waiting');
      cont.textContent = t('Continuer');
      cont.focus({ preventScroll: true });
    };
    setTimeout(release, ms);
    document.addEventListener('visibilitychange', release, { once: true });
  }

  function done() {
    const summary = lesson.finish();
    const before = xpToday(p);
    const res = finishLesson(p, summary);
    app.save();
    play('done');
    body.innerHTML = '';
    foot.innerHTML = '';
    top.style.visibility = 'hidden';
    const crowns = summary.events.filter((e) => e.type === 'mastered');
    const notes = eventNotes(summary.events.filter((e) => ['mastered', 'trapNew', 'trapCleared', 'repair', 'repairDone', 'spoiled', 'skipAhead'].includes(e.type)));
    const mins = Math.floor(summary.seconds / 60);
    const secs = summary.seconds % 60;
    body.append(h('div.done',
      mascot(summary.accuracy >= 0.7 ? 'happy' : 'think', 120),
      h('h1', summary.perfect ? t('Leçon parfaite !') : t('Leçon terminée !')),
      h('div.done-stats',
        h('div.tile.xp', h('small', 'XP'), h('b', `+${summary.xp}`)),
        h('div.tile.acc', h('small', t('Réussite')), h('b', t('{n} %', { n: Math.round(summary.accuracy * 100) }))),
        h('div.tile.time', h('small', t('Temps')), h('b', `${mins}:${String(secs).padStart(2, '0')}`))),
      crowns.length ? h('div.crowns', crowns.map((c) => h('div.crown', '👑', h('span', SKILL_BY_ID[c.skill].title), starRow(3)))) : null,
      notes.length ? h('ul.fb-notes', notes.map((n) => h('li', n))) : null,
      res.goalReached ? h('p.goal-done', t('🎯 Objectif du jour atteint : {xp} / {goal} XP', { xp: xpToday(p), goal: p.dailyGoal })) : h('p.muted', t('Aujourd\'hui : {xp} / {goal} XP', { xp: before + summary.xp, goal: p.dailyGoal })),
      res.streakEvent?.type === 'streak' && res.streakEvent.count > 0 ? h('p.streak-up', tn(res.streakEvent.count, '🔥 Série : {n} jour', '🔥 Série : {n} jours')) : null,
      res.streakEvent?.type === 'freezeEarned' ? h('p.streak-up', t('❄️ Tu gagnes un gel de série ({n} jours d\'affilée !)', { n: p.streak.count })) : null,
      res.streakEvent?.type === 'freezeUsed' ? h('p.streak-up', t('❄️ Un gel a protégé ta série.')) : null,
      res.newBadges.length ? h('div.badges-new', res.newBadges.map((b) => h('div.badge-card', h('span.badge-icon', b.icon), h('b', b.name), h('small', b.desc)))) : null));
    foot.append(h('button.btn.primary.wide', { onclick: () => app.go('home') }, t('Continuer')));
  }

  const onKey = (e) => {
    idle.poke();
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (phase === 'feedback' && e.key === 'Enter') { e.preventDefault(); if (mayContinue()) next(); return; }
    if (phase === 'intro' && e.key === 'Enter') { e.preventDefault(); lesson.answer(item, {}); next(); return; }
    if (phase !== 'answer' || !ctrl) return;
    if (e.key === 'Enter' && !e.shiftKey && !ctrl.ownFlow) { e.preventDefault(); check(); return; }
    // Enter must not also activate the feedback button that takes focus.
    if (e.key === 'Enter') e.preventDefault();
    ctrl.onKey?.(e);
  };
  document.addEventListener('keydown', onKey);
  next();
  return () => { idle.stop(); stopFilms(); document.removeEventListener('keydown', onKey); };
}
