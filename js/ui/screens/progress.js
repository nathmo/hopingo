// Progress: XP over time, stats, skills, badges.

import { h, html } from '../dom.js';
import { SKILLS, UNITS, unitSkills } from '../../content/skills.js';
import { skillFacts } from '../../content/calcul.js';
import { isAutomatic } from '../../engine/facts.js';
import { stars, isUnlocked, isTester, isDue, isSolid, activeTraps } from '../../engine/learner.js';
import { BADGES, xpHistory, xpToday, currentStreak, badgeProgress, badgeUnit, checkBadges } from '../../engine/rewards.js';
import { focusTopic, skillInFocus, trapInFocus } from '../../engine/focus.js';
import { TOPIC_BY_ID, topicOfUnit } from '../../content/topics.js';
import { topBar, bottomNav, starRow } from './common.js';
import { t } from '../../i18n.js';

// Short day names, Sunday first (Date.getDay order).
const DAYS = t('di lu ma me je ve sa').split(' ');

function xpChart(p) {
  const data = xpHistory(p, 14);
  const max = Math.max(p.dailyGoal, ...data.map((d) => d.xp));
  const W = 320;
  const H = 120;
  const bw = W / data.length;
  const goalY = H - 20 - ((H - 30) * p.dailyGoal) / max;
  const bars = data.map((d, i) => {
    const bh = ((H - 30) * d.xp) / max;
    const day = DAYS[new Date(`${d.day}T12:00:00`).getDay()];
    return `<rect x="${i * bw + 3}" y="${H - 20 - bh}" width="${bw - 6}" height="${Math.max(bh, d.xp ? 2 : 0)}" rx="3" class="bar${d.xp >= p.dailyGoal ? ' met' : ''}"><title>${t('{day} : {xp} XP', { day: d.day, xp: d.xp })}</title></rect>
      <text x="${i * bw + bw / 2}" y="${H - 6}" class="bar-label">${day}</text>`;
  }).join('');
  return html(`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('XP des 14 derniers jours')}">
    <line x1="0" x2="${W}" y1="${goalY}" y2="${goalY}" class="goal-line"/>
    <text x="${W - 2}" y="${goalY - 4}" class="goal-label" text-anchor="end">${t('objectif {n}', { n: p.dailyGoal })}</text>
    ${bars}</svg>`);
}

// A badge card: earned, or locked with how far it is.
function badgeCard(p, b, fresh) {
  const earned = !!p.badges[b.id];
  const pr = earned ? null : badgeProgress(p, b);
  return h(`div.badge-card${earned ? '.earned' : ''}${fresh.has(b.id) ? '.fresh' : ''}`,
    fresh.has(b.id) ? h('span.badge-new', t('Nouveau !')) : null,
    h('span.badge-icon', earned ? b.icon : '🔒'), h('b', b.name), h('small', b.desc),
    pr && pr.of > 1 ? h('div.badge-meter', h('div.meter', h('div.meter-fill', { style: { width: `${Math.round((100 * pr.n) / pr.of)}%` } })), h('small', `${pr.n} / ${pr.of}`)) : null);
}

// What a skill is at now, as on the map: ⏰ due, 🔁 to redo, 💎 solid, 🧱 repair.
function skillBadges(st, repairing, id) {
  if (!st) return null;
  return h('span.skill-badges',
    st.mastered && isDue(st) ? h('span.badge-due', { title: t('À réviser') }, '⏰') : null,
    st.spoiledBy && !st.mastered ? h('span.badge-due', { title: t('À revoir') }, '🔁') : null,
    isSolid(st) && !isDue(st) ? h('span.badge-solid', { title: t('Ancré à long terme') }, '💎') : null,
    repairing.has(id) ? h('span.badge-repair', { title: t('En réparation') }, '🩹') : null,
    st.repair ? h('span.badge-repair', { title: t('On consolide d\'abord') }, '🧱') : null);
}

export function progressScreen(root, _args, app) {
  const p = app.profile;
  // Badges are won here too, not only at the end of a lesson.
  const fresh = new Set(checkBadges(p).map((b) => b.id));
  if (fresh.size) app.save();
  const topic = focusTopic(p);
  const x = topic && TOPIC_BY_ID[topic];
  const units = UNITS.filter((u) => !topic || topicOfUnit(u.id) === topic);
  const skills = SKILLS.filter((s) => skillInFocus(p, s.id));
  const acc = p.stats.answers ? Math.round((100 * p.stats.correct) / p.stats.answers) : 0;
  const hours = Math.floor(p.stats.seconds / 3600);
  const mins = Math.round((p.stats.seconds % 3600) / 60);
  const mastered = skills.filter((s) => p.skills[s.id]?.mastered).length;
  const started = skills.filter((s) => p.skills[s.id]?.attempts).length;
  const traps = activeTraps(p).filter((id) => trapInFocus(p, id)).length;
  const repairing = new Set(Object.values(p.skills).map((st) => st.repair).filter(Boolean));
  // The badges of this topic: the general ones and those of its chapters.
  const badges = BADGES.filter((b) => !badgeUnit(b) || units.some((u) => u.id === badgeUnit(b)));
  const earned = badges.filter((b) => p.badges[b.id]);
  // Earned first, then the closest to being earned.
  const order = [...badges].sort((a, b) => {
    const ea = p.badges[a.id] ? 1 : 0;
    const eb = p.badges[b.id] ? 1 : 0;
    if (ea !== eb) return eb - ea;
    if (fresh.has(a.id) !== fresh.has(b.id)) return fresh.has(a.id) ? -1 : 1;
    const pa = badgeProgress(p, a);
    const pb = badgeProgress(p, b);
    return pb.n / (pb.of || 1) - pa.n / (pa.of || 1);
  });
  const main = h('main.page',
    h('h1', t('Mes progrès')),
    h('p.progress-topic', { style: x ? { '--unit': x.color } : null }, x ? `${x.icon} ${t(x.title)}` : `🌐 ${t('Tous les thèmes')}`,
      h('small.muted', ' · ', t('change le thème avec la pastille en haut'))),
    h('div.tiles',
      h('div.tile', h('small', t('Compétences')), h('b', `👑 ${mastered}/${skills.length}`), h('small', t('{n} commencées', { n: started }))),
      h('div.tile', h('small', t('Succès')), h('b', `🏅 ${earned.length}/${badges.length}`)),
      h('button.tile', { type: 'button', onclick: () => app.go('traps') }, h('small', t('Pièges actifs')), h('b', `🪤 ${traps}`)),
      h('div.tile', h('small', t('XP total')), h('b', String(p.xp))),
      h('div.tile', h('small', t('Aujourd\'hui')), h('b', `${xpToday(p)}/${p.dailyGoal}`)),
      h('div.tile', h('small', t('Série')), h('b', `🔥 ${currentStreak(p).count}`), h('small', t('record {n}', { n: p.streak.best }))),
      h('div.tile', h('small', t('Réussite')), h('b', t('{n} %', { n: acc })), h('small', t('{n} réponses', { n: p.stats.answers }))),
      h('div.tile', h('small', t('Temps')), h('b', hours ? t('{h} h {m}', { h: hours, m: mins }) : `${mins} min`), h('small', t('{n} leçons', { n: p.stats.lessons })))),
    h('section', h('h2', t('Succès')),
      h('div.badges', order.map((b) => badgeCard(p, b, fresh)))),
    h('section', h('h2', t('XP des 14 derniers jours')), xpChart(p)),
    h('section', h('h2', t('Compétences')),
      units.map((u) => h('div.skill-unit',
        h('h3.skill-unit-title', { style: { '--unit': u.color } }, u.title),
        h('div.skill-list', unitSkills(u.id).map((s) => {
          const st = p.skills[s.id];
          const unlocked = isUnlocked(p, s.id);
          return h(`div.skill-row${unlocked ? '' : '.locked'}`,
            h('span.skill-icon', unlocked ? s.icon : isTester(p) ? '🔓' : '🔒'),
            h('div.skill-main', h('b', s.title, skillBadges(st, repairing, s.id)),
              s.facts ? factCount(p, s.id) : null,
              h('div.meter', h('div.meter-fill', { style: { width: `${Math.round((st?.p ?? 0) * 100)}%` } }))),
            h('div.skill-side', starRow(stars(st)), st ? h('small', st.testedOut && !st.attempts ? 'test' : t('niv. {n}', { n: st.level })) : null));
        }))))));
  root.append(topBar(app), main, bottomNav(app, 'progress'));
}

// "32 / 55 faits automatiques" for times tables and other fact skills.
function factCount(p, skillId) {
  const keys = skillFacts(skillId);
  const n = keys.filter((k) => isAutomatic(p, k)).length;
  return h('div.skill-facts', t('{n} / {total} faits automatiques', { n, total: keys.length }));
}
