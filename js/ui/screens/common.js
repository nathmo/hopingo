// Pieces shared by the main screens: top bar and bottom navigation.

import { h, html } from '../dom.js';
import { currentStreak, xpToday } from '../../engine/rewards.js';
import { activeTraps } from '../../engine/learner.js';
import { t } from '../../i18n.js';
import { TOPICS, TOPIC_BY_ID } from '../../content/topics.js';
import { focusTopic, setFocusTopic, trapInFocus } from '../../engine/focus.js';

// The chip of the chosen topic, next to the name: a tap opens the list of
// topics. Traps and progress follow it.
function topicChip(app) {
  const p = app.profile;
  const cur = focusTopic(p);
  const x = cur && TOPIC_BY_ID[cur];
  const wrap = h('div.topic-chip-wrap');
  const menu = h('div.topic-menu', { hidden: true },
    h('small.muted', t('Ce que je travaille')),
    ...[null, ...TOPICS.map((y) => y.id)].map((id) => {
      const y = id && TOPIC_BY_ID[id];
      return h(`button.topic-menu-item${id === cur ? '.active' : ''}`, {
        type: 'button',
        style: y ? { '--unit': y.color } : null,
        onclick: () => {
          setFocusTopic(p, id);
          app.save();
          // On the map, the chosen topic opens; elsewhere the screen is redrawn.
          if (app.current === 'home') app.go('home', { topic: id });
          else app.go(app.current || 'home', app.args || {});
        },
      }, y ? `${y.icon} ${t(y.title)}` : `🌐 ${t('Tous les thèmes')}`);
    }));
  const chip = h('button.topic-chip', {
    type: 'button',
    title: t('Choisir le thème que je travaille'),
    style: x ? { '--unit': x.color } : null,
    onclick: (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; },
  }, x ? `${x.icon} ${t(x.title)}` : `🌐 ${t('Tous les thèmes')}`, h('span.topic-chip-caret', '▾'));
  document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) menu.hidden = true; });
  wrap.append(chip, menu);
  return wrap;
}

function ring(value, max) {
  const r = 15;
  const c = 2 * Math.PI * r;
  const f = Math.min(1, value / max);
  return html(`<svg class="ring" viewBox="0 0 40 40" width="40" height="40">
    <circle cx="20" cy="20" r="${r}" class="ring-bg"/>
    <circle cx="20" cy="20" r="${r}" class="ring-fg${f >= 1 ? ' full' : ''}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - f)}"/>
  </svg>`);
}

export function topBar(app) {
  const p = app.profile;
  const s = currentStreak(p);
  const xp = xpToday(p);
  const traps = activeTraps(p).filter((id) => trapInFocus(p, id)).length;
  return h('header.topbar',
    h('div.who-row',
      h('button.who', { onclick: () => app.go('profiles'), title: t('Changer de profil') }, h('span.avatar.small', p.avatar), h('span', p.name)),
      topicChip(app)),
    h('div.stats',
      h(`span.stat.streak${s.today ? '.lit' : ''}`, { title: s.today ? t('Série de jours') : t('Fais une leçon aujourd\'hui pour garder ta série') }, '🔥', h('b', String(s.count)), p.streak.freezes ? h('small', `❄${p.streak.freezes}`) : null),
      h('button.stat.goal', { onclick: () => app.go('progress'), title: t('Objectif du jour : {xp}/{goal} XP', { xp, goal: p.dailyGoal }) }, ring(xp, p.dailyGoal), h('b', `${xp}`)),
      h(`button.stat.traps${traps ? '.has' : ''}`, { onclick: () => app.go('traps'), title: t('Mes pièges') }, '🪤', h('b', String(traps)))));
}

export function bottomNav(app, current) {
  // « Chemin » from the path itself goes back to the topics.
  const item = (name, icon, label) => h(`button.nav-item${current === name ? '.active' : ''}`, { onclick: () => app.go(name, current === 'home' && name === 'home' ? { topic: null } : {}) }, h('span.nav-icon', icon), h('span', label));
  return h('nav.bottomnav',
    item('home', '🧭', t('Chemin')),
    item('traps', '🪤', t('Pièges')),
    item('progress', '📈', t('Progrès')),
    app.store.listProfiles().length > 1 ? item('board', '🏆', t('Classe')) : null,
    item('settings', '⚙️', t('Réglages')));
}

export const starRow = (n) => h('span.stars', [0, 1, 2].map((i) => h(`span.star${i < n ? '.on' : ''}`, '★')));
