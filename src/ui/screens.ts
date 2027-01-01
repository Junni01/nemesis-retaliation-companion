import type { GameState } from '../game/types';
import { MANUAL_EXAMPLES } from '../data/catalog';
import { LAST_ROUND, PHASES, PHASE_NAMES } from '../game/constants';
import { message, unreadable, unreadableSave } from '../game/state';
import { attackReveal, larvaAttackReveal } from './attack-screens';
import { bagDevelopmentReveal, eventReveal, explorationReveal, queenHealthReveal } from './card-screens';
import { effects, suspense } from './effects';
import { button, escapeHtml } from './html';
import {
  hazardRollReveal,
  hazardTokenReveal,
  inlineNoiseReveal,
  noiseRollReveal,
  noiseTokenReveal,
  tokenRadar,
} from './noise-screens';
import { consoleHTML } from './radar';
import { bag } from './readouts';
import { setupHTML } from './reference-screens';
import { componentSource, gatherHelp, helpHTML, rule, targetingReminder } from './reminders';
import { gameOverHTML, landerHTML } from './round-track';
import { attackHTML, tabHTML } from './tabs';

export function screenHTML(s: GameState) {
  if (s.page === 'queendraw') s = { ...s, page: 'home' };
  let html = message
    ? '<p class="error" role="alert">' +
      escapeHtml(message) +
      '</p>' +
      (unreadable && message.startsWith('Could not load')
        ? '<div class="actions">' + button('Download old save', 'oldsave') + '</div>'
        : '')
    : '';
  if (s.page === 'setup') html += setupHTML(true);
  if (s.page === 'home' && s.unstarted)
    html +=
      '<section class="welcome"><h1>New game</h1><p>The app runs the Event, Exploration, Attack and Queen Health decks, and the Intruder bag. Everything else stays on the table.</p><h2 id="welcome-label">How many players?</h2><div class="player-choice" role="group" aria-labelledby="welcome-label">' +
      [2, 3, 4, 5].map((n) => button(n, 'new:' + n)).join('') +
      '</div><div class="actions">' +
      button('Import a saved game', 'import') +
      '</div></section>';
  else if (s.page === 'home')
    html += (s.result ? button('Resume report', 'result', 'primary resume') : '') + tabHTML(s);
  if (s.page === 'lander') html += landerHTML();
  if (s.page === 'gameover') html += gameOverHTML(s);

  if (s.page === 'attack') html += attackHTML(s);
  if (s.page === 'result') {
    const r = s.result;
    if (!r) return html + button('Main screen', 'home', 'primary');
    if (r.inlineNoise) {
      html += inlineNoiseReveal(r);
    } else if (r.kind === 'noise' && r.value === 'Hazard') {
      html += hazardRollReveal(r);
    } else if (r.kind === 'larva') {
      html += larvaAttackReveal();
    } else if (r.kind === 'queen') {
      html += queenHealthReveal(r, s);
    } else if (r.kind === 'noise' && r.value !== 'Hazard') {
      html += noiseRollReveal(r);
    } else if (r.kind === 'token' && r.type === 'Hazard') {
      html += consoleHTML(tokenRadar(r), hazardTokenReveal(r));
    } else if (r.kind === 'token' && r.type === 'Noise marker') {
      html += consoleHTML(tokenRadar(r), noiseTokenReveal(r));
    } else if (r.kind === 'attack') {
      html += attackReveal(r);
    } else if (r.kind === 'explore') {
      html += explorationReveal(r);
    } else if (r.kind === 'event') {
      html += eventReveal(r, s);
    } else if (r.kind === 'token' && r.type === 'Bag development') {
      html += bagDevelopmentReveal(r, s);
    } else {
      html +=
        '<h1>' +
        escapeHtml(r.title) +
        '</h1><div class="panel instructions">' +
        escapeHtml(r.text) +
        '</div><div class="actions">' +
        button('Acknowledged', 'done', 'primary') +
        '</div>';
    }
  }

  if (s.page === 'flow') {
    const drawn = s.eventDrawnRound === s.round,
      next = s.round + 1;
    const tasks = [
      ['1 Hit to each Intruder in a burning room. No die roll: only a Larva can die.', 'Nest on fire: destroy 1 Egg.'],
      [
        'Room by room from the top-left, largest Intruder first: resolve each attack before the next.',
        'Secure tokens do not prevent these attacks.',
      ],
      [],
      [],
      [
        'Pass the Starting Player token clockwise.',
        'Refill Action hands to 5 cards. Body Serious Wound: 4.',
        s.round >= LAST_ROUND
          ? 'This was the last cycle: the game ends.'
          : 'Move the Round marker to ' +
            next +
            '.' +
            (s.autodestruction === next
              ? ' Autodestruction destroys the Facility and ends the game.'
              : s.lander.status === 'track' && s.lander.round === next
                ? ' The Lander arrives.'
                : ''),
      ],
    ][s.phase!];
    html +=
      '<div class="micro">Cycle ' +
      s.round +
      ' · ' +
      (s.phase! + 1) +
      '/' +
      PHASES.length +
      '</div><h1>' +
      PHASE_NAMES[s.phase!] +
      '</h1><div class="steps" aria-hidden="true">' +
      PHASES.map((_, i) => '<span class="step' + (i <= s.phase! ? ' active' : '') + '"></span>').join('') +
      '</div>';
    if (s.phase === 2 && !drawn && s.lander.status === 'landed')
      html +=
        '<div class="secure-box"><strong>Launch the Lander now?</strong><p>Any one Character inside may decide. Everyone aboard Escapes, and the Lander leaves the game.</p>' +
        button('Launch the Lander', 'launch') +
        '</div>';
    if (tasks.length)
      html +=
        '<ul class="round-tasks">' + tasks.map((t: string) => '<li>' + escapeHtml(t) + '</li>').join('') + '</ul>';
    html += '<div class="actions">';
    if (s.result) html += button('Resume report', 'result', 'primary');
    else if (s.phase === 1) html += button('Hostile attacks', 'attack');
    if (s.phase === 2)
      html += drawn
        ? '<button disabled>Event received</button>'
        : button('Receive transmission', 'draw:event', 'primary');
    html +=
      (s.phase === 2 && !drawn
        ? ''
        : button(
            s.phase === 4
              ? s.round >= LAST_ROUND
                ? 'Final report'
                : 'Begin cycle ' + next
              : 'Next: ' + PHASE_NAMES[s.phase! + 1],
            'next',
            'primary',
          )) + '</div>';
    if (s.phase === 1)
      html += helpHTML(
        rule(
          'Secure tokens',
          '<p>The Intruders are already in the room, so Secure tokens do not prevent these attacks. Other applicable Item or Action effects may still prevent an attack.</p>',
        ),
        targetingReminder(false),
      );
    if (s.phase === 3)
      html += '<details class="exploration-rules"><summary>Adjust bag contents</summary>' + bag() + '</details>';
  }

  if (s.page === 'examples') {
    html += '<h1>Component reference</h1>';
    for (const c of MANUAL_EXAMPLES)
      html +=
        '<article class="panel example"><h2>' +
        escapeHtml(c.title) +
        '</h2>' +
        (c.image ? '<img class="card-image" src="' + c.image + '" alt="' + escapeHtml(c.title) + '">' : '') +
        '<p class="instructions">' +
        escapeHtml(c.text) +
        '</p></article>';
  }
  if (s.page === 'history')
    html +=
      button('‹ Back', 'back', 'back-button') +
      '<h1>Session log</h1>' +
      (s.log.length
        ? s.log
            .slice(0, 100)
            .map(
              (x) =>
                '<div class="log">' +
                escapeHtml(/^Installed |placeholder|prototype/i.test(x.text) ? 'Game updated.' : x.text) +
                '<small>' +
                escapeHtml(new Date(x.time).toLocaleString()) +
                '</small></div>',
            )
            .join('')
        : '<div class="panel">No actions yet.</div>');
  if (s.page === 'settings') {
    html +=
      button('‹ Back', 'back', 'back-button') +
      '<h1>Settings & backup</h1><p>Export a backup to move your game to another device.</p><div class="actions">' +
      button('Export game', 'export', 'primary') +
      button('Import game', 'import') +
      button('Download app', 'download') +
      '</div><section class="panel"><h2>Screen effects</h2><p>The monitor frame, glow, scanlines and animations.</p>' +
      button(effects ? 'Turn effects off' : 'Turn effects on', 'effects:' + (effects ? 'off' : 'on')) +
      '</section><section class="panel"><h2>Suspense</h2><p>A short build-up before a roll, card or token is shown. Tap to skip it.</p>' +
      button(suspense ? 'Turn suspense off' : 'Turn suspense on', 'suspense:' + (suspense ? 'off' : 'on')) +
      '</section><section class="panel"><h2>Offline app</h2><p id="offline-status" role="status">Preparing offline copy…</p><button type="button" id="offline-retry" hidden>Try again</button><button type="button" id="app-update" hidden>Update app</button><p class="note">On iPhone: Safari → Share → Add to Home Screen. Open the Home Screen app online once and wait for Ready offline. Export a backup before transferring a game between Safari and the Home Screen app.</p></section>' +
      (unreadableSave()
        ? '<section class="panel"><h2>Old save</h2><p>A saved game could not be loaded, so it was kept separately.</p>' +
          button('Download old save', 'oldsave') +
          '</section>'
        : '') +
      '<h2>Adjust bag contents</h2><p class="note">Use when an effect instructs you to add or remove tokens.</p>' +
      bag() +
      '<div class="actions">' +
      button('Start new game', 'confirm') +
      '</div>' +
      componentSource();
  }

  return gatherHelp(html);
}
