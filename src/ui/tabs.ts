import type { GameState, TabName } from '../game/types';
import { attackerChoices } from './attack-screens';
import { button, icon, type ICONS } from './html';
import { consoleHTML, radarHTML } from './radar';
import { telemetryHTML, vitalsPath } from './readouts';
import { attackPrevention, targetingReminder } from './reminders';
import { roundTrackHTML } from './round-track';
import { CLAWS } from './stage';

// Most used first.
const TABS: [TabName, keyof typeof ICONS, string, string][] = [
  ['noise', 'marker', 'Noise', 'Noise'],
  ['attack', 'attack', 'Attack', 'Intruder attack'],
  ['explore', 'explore', 'Explore', 'Exploration'],
  ['queen', 'queen', 'Queen', 'Queen health'],
  ['round', 'round', 'Round', 'Round'],
];

/** The tabs belong to the game itself, not to setup, settings or the end of the game. */
export const hasTabs = (s: GameState) =>
  !s.unstarted && ['home', 'attack', 'result', 'flow', 'lander', 'queendraw'].includes(s.page);

/** Keeps the lit tab in step with the screen: a result belongs to the tab where it was drawn. */
export function normalizeTab(s: GameState) {
  const known = (name?: TabName) => TABS.some(([tab]) => tab === name);
  if (!known(s.tab)) s.tab = 'noise';
  if (s.result?.tab && !known(s.result.tab)) s.result.tab = 'noise';
  if (s.page === 'flow' || s.page === 'lander') s.tab = 'round';
  if (s.page === 'result' && s.result) s.tab = s.result.tab ||= s.tab;
}

export function tabsHTML(s: GameState) {
  return TABS.map(([tab, picture, short, full]) => {
    const open = tab !== s.tab && (s.result?.tab === tab || (tab === 'round' && s.phase !== null));
    return (
      '<button data-a="tab:' +
      tab +
      '" aria-label="' +
      full +
      (open ? ' · unfinished' : '') +
      '"' +
      (tab === s.tab ? ' aria-current="page"' : '') +
      '>' +
      icon(picture) +
      '<span class="tab-short">' +
      short +
      '</span><span class="tab-full">' +
      full +
      '</span>' +
      (open ? '<i class="tab-open"></i>' : '') +
      '</button>'
    );
  }).join('');
}

function hexMap() {
  const hex = (x: number, y: number, cls = '') =>
    '<path class="' + cls + '" d="m' + x + ' ' + (y - 32) + ' 27.700 16v32l-27.700 16-27.700-16v-32Z"/>';
  return (
    '<svg class="hex-map" viewBox="0 0 240 240" aria-hidden="true">' +
    Array.from({ length: 6 }, (_, i) => {
      const angle = (i * Math.PI) / 3;
      return hex(Math.round(120 + 66 * Math.cos(angle)), Math.round(120 + 66 * Math.sin(angle)), 'unknown');
    }).join('') +
    hex(120, 120, 'here') +
    '</svg>'
  );
}

export function attackHTML(s: GameState) {
  return consoleHTML(
    CLAWS,
    '<h1>Who attacks?</h1>' +
      attackerChoices(s.attackSelection?.type) +
      '<p class="note">Attack prevented? ' +
      (s.attackSelection
        ? 'Cancel: no card is drawn.</p><div class="actions">' +
          button('Cancel · No card drawn', 'cancelattack') +
          '</div>'
        : 'Draw no card.</p>') +
      targetingReminder(false) +
      attackPrevention(),
  );
}

/** Everything that can wake the radar, most used first. */
function noiseHTML() {
  const action = (picture: keyof typeof ICONS, title: string, text: string, name: string, cls = '') =>
    '<button class="choice noise-action' +
    cls +
    '" data-a="' +
    name +
    '">' +
    icon(picture) +
    '<span><b>' +
    title +
    '</b><small>' +
    text +
    '</small></span></button>';
  return consoleHTML(
    radarHTML({}),
    '<h1>Noise</h1><div class="choices">' +
      action('die', 'Noise roll', 'Roll for noise', 'noise', ' main-action') +
      action('marker', 'Noise marker', 'Resolve a noise marker', 'token:Noise marker') +
      action('hazard', 'Hazard symbol', 'Resolve a hazard symbol', 'manualhazard') +
      '</div>',
  );
}

function roundHTML(s: GameState) {
  return (
    '<h1 class="visually-hidden">Round</h1><div class="home-round">' +
    (s.over
      ? '<button class="hero" data-a="gameoverpage"><b>End of the game</b><small>Final checks and winners</small></button>'
      : '<button class="hero" data-a="begin"><b>' +
        (s.phase === null ? 'End round' : 'Resume round') +
        '</b><small>Burning → Attacks → Event → Bag → Cleanup</small></button>' +
        roundTrackHTML(s)) +
    '</div>' +
    telemetryHTML(s)
  );
}

/** What a tab shows before anything is rolled or drawn. */
export function tabHTML(s: GameState) {
  const view = (picture: string, title: string, text: string, label: string, action: string) =>
    consoleHTML(
      picture,
      '<h1>' +
        title +
        '</h1><p>' +
        text +
        '</p><div class="actions">' +
        (action ? button(label, action, 'primary') : '<button disabled>' + label + '</button>') +
        '</div>',
    );
  const queen = s.decks.queen.length;
  switch (s.tab) {
    case 'attack':
      return attackHTML(s);
    case 'explore':
      return view(hexMap(), 'Exploration', 'Resolve an exploration card', 'Draw exploration card', 'draw:explore');
    case 'queen':
      return view(
        '<svg class="vitals' +
          (queen ? '' : ' flat') +
          '" viewBox="0 0 300 48" preserveAspectRatio="none" aria-hidden="true"><path d="' +
          vitalsPath(queen ? 1 : 0) +
          '"/><path class="vitals-pulse" pathLength="100" d="' +
          vitalsPath(queen ? 1 : 0) +
          '"/></svg>',
        'Queen health',
        queen ? 'Resolve a queen health card' : 'The Queen is dead',
        'Draw queen health card',
        queen ? 'draw:queen' : '',
      );
    case 'round':
      return roundHTML(s);
    default:
      return noiseHTML();
  }
}
