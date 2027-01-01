import type { GameState, TabName } from '../game/types';
import { attackerChoices } from './attack-screens';
import { actionRow, button, icon, type ICONS } from './html';
import { consoleHTML, radarHTML } from './radar';
import { telemetryHTML, vitalsPath } from './readouts';
import { attackPrevention, helpHTML, rule, targetingReminder } from './reminders';
import { roundTrackHTML } from './round-track';
import { CLAWS } from './stage';

// Most used first.
const TABS: [TabName, keyof typeof ICONS, string][] = [
  ['noise', 'marker', 'Tracker'],
  ['attack', 'attack', 'Hostiles'],
  ['explore', 'explore', 'Survey'],
  ['queen', 'queen', 'Queen'],
  ['round', 'round', 'Cycle'],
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
  return TABS.map(([tab, picture, name]) => {
    const open = tab !== s.tab && (s.result?.tab === tab || (tab === 'round' && s.phase !== null));
    return (
      '<button data-a="tab:' +
      tab +
      '" aria-label="' +
      name +
      (open ? ' · unfinished' : '') +
      '"' +
      (tab === s.tab ? ' aria-current="page"' : '') +
      '>' +
      icon(picture) +
      '<span>' +
      name +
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
    '<h1>Identify hostile</h1>' +
      attackerChoices(s.attackSelection?.type) +
      (s.attackSelection
        ? '<div class="actions">' + button('Attack prevented · Stand down', 'cancelattack') + '</div>'
        : '') +
      helpHTML(targetingReminder(false), attackPrevention()),
  );
}

/** Everything that can wake the radar, most used first. */
function noiseHTML() {
  return consoleHTML(
    radarHTML({}),
    '<h1>Motion tracker</h1><div class="choices">' +
      actionRow('die', 'Scan corridors', 'noise') +
      actionRow('marker', 'Investigate signal', 'token:Noise marker') +
      actionRow('hazard', 'Proximity alert', 'manualhazard') +
      '</div>' +
      helpHTML(
        rule(
          'Motion tracker',
          '<p><strong>Scan corridors:</strong> make a Noise roll.</p><p><strong>Investigate signal:</strong> resolve a Noise marker.</p><p><strong>Proximity alert:</strong> resolve a Hazard symbol.</p>',
        ),
      ),
  );
}

function roundHTML(s: GameState) {
  return (
    '<h1 class="visually-hidden">Cycle</h1><div class="home-round">' +
    (s.over
      ? '<button class="hero" data-a="gameoverpage"><b>Final report</b></button>'
      : '<button class="hero" data-a="begin"><b>' +
        (s.phase === null ? 'End cycle' : 'Resume cycle') +
        '</b></button>' +
        roundTrackHTML(s)) +
    '</div>' +
    telemetryHTML(s)
  );
}

/** What a tab shows before anything is rolled or drawn. */
export function tabHTML(s: GameState) {
  const view = (picture: string, title: string, label: string, action: string) =>
    consoleHTML(
      picture,
      '<h1>' +
        title +
        '</h1><div class="actions">' +
        (action ? button(label, action, 'primary') : '<button disabled>' + label + '</button>') +
        '</div>',
    );
  const queen = s.decks.queen.length;
  switch (s.tab) {
    case 'attack':
      return attackHTML(s);
    case 'explore':
      return view(hexMap(), 'Survey', 'Survey new room', 'draw:explore');
    case 'queen':
      return view(
        '<svg class="vitals' +
          (queen ? '' : ' flat') +
          '" viewBox="0 0 300 48" preserveAspectRatio="none" aria-hidden="true"><path d="' +
          vitalsPath(queen ? 1 : 0) +
          '"/><path class="vitals-pulse" pathLength="100" d="' +
          vitalsPath(queen ? 1 : 0) +
          '"/></svg>',
        'The Queen',
        queen ? 'Read vital signs' : 'The Queen is dead',
        queen ? 'draw:queen' : '',
      );
    case 'round':
      return roundHTML(s);
    default:
      return noiseHTML();
  }
}
