import type { GameState } from '../game/types';
import { PROCEDURES } from '../data/reference';
import { LAST_ROUND } from '../game/constants';
import { button, escapeHtml } from './html';

export function autodestructionLabel(s: GameState) {
  return s.autodestruction === null
    ? 'Off'
    : s.autodestruction > LAST_ROUND
      ? 'At game end'
      : 'Round ' + s.autodestruction;
}

export function landerLabel(s: GameState) {
  return {
    track: 'Arrives Round ' + s.lander.round,
    arriving: 'Arriving now',
    landed: 'In the Landing Zone',
    destroyed: 'Destroyed',
    launched: 'Launched',
  }[s.lander.status];
}

export function trackCellsHTML(s: GameState) {
  const lander = s.lander.status === 'track' ? s.lander.round : null;
  return (
    '<div class="track-cells" role="img" aria-label="Round ' +
    s.round +
    ' of ' +
    LAST_ROUND +
    '">' +
    Array.from({ length: LAST_ROUND }, (_, i) => {
      const n = i + 1,
        boom = s.autodestruction === n;
      return (
        '<span class="' +
        (n < s.round ? 'past' : n === s.round ? 'now' : '') +
        (lander === n ? ' lander' : '') +
        (boom ? ' boom' : '') +
        '"><b>' +
        (boom ? 'A' : lander === n ? 'L' : '') +
        '</b>' +
        n +
        '</span>'
      );
    }).join('') +
    '</div>'
  );
}

export function roundTrackHTML(s: GameState) {
  const row = (name: string, value: string, controls: string) =>
    '<div class="row"><span>' +
    name +
    '<span class="sr"> · </span><b>' +
    value +
    '</b></span><div>' +
    controls +
    '</div></div>';
  const step = (text: string, label: string, action: string, off: boolean) =>
    '<button aria-label="' + label + '" data-a="' + action + '" ' + (off ? 'disabled' : '') + '>' + text + '</button>';
  return (
    '<section class="panel round-track"><h2>Round track</h2>' +
    trackCellsHTML(s) +
    row(
      'Lander',
      landerLabel(s),
      s.lander.status === 'track'
        ? step('−', 'Move Lander 1 round earlier', 'landermove:-1', s.lander.round <= s.round) +
            step('+', 'Move Lander 1 round later', 'landermove:1', s.lander.round >= LAST_ROUND)
        : s.lander.status === 'arriving'
          ? button('Resolve', 'landerpage', 'primary')
          : '',
    ) +
    row(
      'Autodestruction',
      autodestructionLabel(s),
      s.autodestruction === null ? button('Activate', 'autodestruct:on') : button('Turn off', 'autodestruct:off'),
    ) +
    '<details class="exploration-rules"><summary>End the game now</summary><p>Use when no Characters are left in play, or the Facility is destroyed because the Fire markers ran out.</p><div class="actions">' +
    button('No Characters left in play', 'endgame:early') +
    button('Facility destroyed', 'endgame:destroyed') +
    '</div></details></section>'
  );
}

export function landerHTML() {
  return (
    '<div class="micro">Round track</div><h1>The Lander arrives</h1><p>Reveal the top Anti-Aircraft token.</p><section class="panel"><h2>Inactive, or tokens removed from the game</h2><p>The Lander lands. Place it in the Landing Zone and remove the Anti-Aircraft tokens from the game.</p>' +
    button('Inactive · Lander lands', 'lander:landed', 'primary') +
    '</section><section class="panel"><h2>Active</h2><p>The Lander is destroyed. Remove its token from the game.</p>' +
    button('Active · Lander destroyed', 'lander:destroyed') +
    '</section>'
  );
}

export function gameOverHTML(s: GameState) {
  const destroyed =
    'The Facility is destroyed. Everyone who has not Escaped dies, including Hibernated Characters and anyone waiting in the Lander. All Intruders, including the Queen, are dead, and the Nest is destroyed.';
  const intro = {
    time: 'Round 14 is over. Characters who have not Escaped or Hibernated die. Waiting in the Lander does not count as Escaping.',
    early: 'No Characters are left in play.',
    destroyed,
  }[s.over!];
  return (
    '<div class="micro">Game over</div><h1>End of the game</h1><p>' +
    intro +
    '</p>' +
    (s.over !== 'destroyed' && s.autodestruction !== null
      ? '<div class="attack-branch lethal"><h2 class="attack-condition">Autodestruction is active</h2><p>Resolve it first. ' +
        destroyed +
        '</p></div>'
      : '') +
    '<ol class="entrance-steps">' +
    PROCEDURES.endgame[2]
      .slice(1)
      .map((x) => '<li>' + escapeHtml(x) + '</li>')
      .join('') +
    '</ol><p class="note">Rulebook · page 39</p><div class="actions">' +
    button('Start new game', 'confirm', 'primary') +
    (s.over === 'time' ? '' : button('Not finished · Keep playing', 'keepplaying')) +
    '</div>'
  );
}
