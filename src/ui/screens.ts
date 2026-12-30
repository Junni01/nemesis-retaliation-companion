import type { GameState } from '../game/types';
import { CATALOG, MANUAL_EXAMPLES } from '../data/catalog';
import { LAST_ROUND, PHASES } from '../game/constants';
import { message, unreadable, unreadableSave } from '../game/state';
import { attackReveal, attackerChoices, larvaAttackReveal } from './attack-screens';
import { bagDevelopmentReveal, eventReveal, explorationReveal, queenHealthReveal } from './card-screens';
import { explorationDiagram } from './diagram';
import { effects, suspense } from './effects';
import { button, escapeHtml, icon } from './html';
import {
  componentReveal,
  hazardRollReveal,
  hazardTokenReveal,
  inlineNoiseReveal,
  noiseRollReveal,
  noiseTokenReveal,
} from './noise-screens';
import { bag, homeStatusHTML, telemetryHTML } from './readouts';
import { setupHTML } from './reference-screens';
import {
  attackModifiers,
  attackPrevention,
  componentSource,
  returnTitle,
  ruleReminders,
  targetingReminder,
} from './reminders';
import { gameOverHTML, landerHTML, roundTrackHTML } from './round-track';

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
  else if (s.page === 'home') {
    html +=
      '<div class="home-layout"><div class="home-actions"><h1 class="visually-hidden">Actions</h1>' + homeStatusHTML(s);
    if (s.result) html += button('Resume unresolved draw', 'result', 'primary');
    html += '<div class="grid">';
    const queenDead = !s.decks.queen.length;
    // The small line says when to use each action.
    for (const [index, [name, title, desc, action]] of (
      [
        ['explore', 'Exploration card', 'You enter a new room', 'draw:explore'],
        ['attack', 'Intruder attack', 'An Intruder attacks', 'attack'],
        ['marker', 'Noise marker', 'Draw for a corridor', 'token:Noise marker'],
        ['hazard', 'Hazard', 'You rolled it on the die', 'manualhazard'],
        ['queen', 'Queen health', queenDead ? 'Queen dead · No cards left' : 'Her Hits track is full', 'draw:queen'],
        ['die', 'Noise roll', 'Roll here, not the die', 'noise'],
      ] as const
    ).entries())
      html +=
        '<button class="tile" data-a="' +
        action +
        '"' +
        (name === 'queen' && queenDead ? ' disabled' : '') +
        '><span class="tile-top">' +
        icon(name) +
        '<span class="tile-number" aria-hidden="true">0' +
        (index + 1) +
        '</span></span><b>' +
        title +
        '</b><small>' +
        desc +
        '</small></button>';
    html +=
      '</div>' +
      button(
        '<span>Items &amp; special effects</span><span aria-hidden="true">›</span>',
        'component:items',
        'wide-row',
      ) +
      telemetryHTML(s) +
      '</div><div class="home-round">';
    html += s.over
      ? '<button class="hero" data-a="gameoverpage"><b>End of the game</b><small>Final checks and winners</small></button>'
      : '<button class="hero" data-a="begin"><b>' +
        (s.phase === null ? 'End round' : 'Resume round') +
        '</b><small>Burning → Attacks → Event → Bag → Cleanup</small></button>' +
        roundTrackHTML(s) +
        '</div></div>';
  }
  if (s.page === 'lander') html += landerHTML();
  if (s.page === 'gameover') html += gameOverHTML(s);

  if (s.page === 'attack') {
    html +=
      '<h1>Who attacks?</h1>' +
      attackerChoices(s.attackSelection?.type) +
      '<p class="note">Attack prevented? Cancel: no card is drawn.</p><div class="actions">' +
      button('Cancel · No card drawn', 'cancelattack') +
      '</div>' +
      targetingReminder(false) +
      attackPrevention();
  }
  if (s.page === 'result') {
    let r = s.result;
    if (r?.kind === 'attack') {
      const c = CATALOG.attack.find((c) => c.id === r!.cardId);
      if (c) r = { ...r, text: c.effects[r.type!] || c.text };
    }
    if (r?.kind === 'queen') {
      const c = CATALOG.queen.find((c) => c.id === r!.cardId);
      if (c)
        r = {
          ...r,
          text:
            'Discard ' +
            c.extra +
            ' additional card(s) without revealing them.\n\n' +
            c.text +
            (c.effect === 'tokens' ? '\nQueen tokens were added when this card was drawn.' : '') +
            '\n\nReset the physical Hits track to 0.' +
            (!s.decks.queen.length ? '\nQUEEN DEAD: resolve this effect and remove her model.' : ''),
        };
    }
    if (r?.kind === 'explore') {
      const c = CATALOG.explore.find((c) => c.id === r!.cardId || c.title === r!.title);
      if (c)
        r = {
          ...r,
          text: c.text + (c.remove ? '\n\nRemove this card permanently, even if entrance effects are skipped.' : ''),
        };
    }
    if (r?.kind === 'event') {
      const c = CATALOG.event.find((c) => c.id === r!.cardId || c.title === r!.title);
      if (c)
        r = {
          ...r,
          text:
            c.text +
            (r.reshuffled ? '\n\nEvent deck reshuffled, including this card.' : '') +
            (r.bagApplied ? '\n\nBag effect already applied.' : ''),
        };
    }
    if (!r) return html + '<h1>Actions</h1>' + button('Return to actions', 'home', 'primary');
    if (r.inlineNoise) {
      html += inlineNoiseReveal(r, s);
    } else if (r.kind === 'noise' && r.value === 'Hazard') {
      html += hazardRollReveal(r, s);
    } else if (r.kind === 'larva') {
      html += larvaAttackReveal(s);
    } else if (r.kind === 'queen') {
      html += queenHealthReveal(r, s);
    } else if (r.kind === 'noise' && r.value !== 'Hazard') {
      html += noiseRollReveal(r, s);
    } else if (r.kind === 'token' && r.type === 'Hazard') {
      html += hazardTokenReveal(r, s);
    } else if (r.kind === 'token' && r.type === 'Noise marker') {
      html += noiseTokenReveal(r, s);
    } else if (r.kind === 'attack') {
      html += attackReveal(r, s);
    } else if (r.kind === 'component') {
      html += componentReveal(r);
    } else if (r.kind === 'explore') {
      html += explorationReveal(r, s);
    } else if (r.kind === 'event') {
      html += eventReveal(r, s);
    } else if (r.kind === 'token' && r.type === 'Bag development') {
      html += bagDevelopmentReveal(r, s);
    } else {
      html +=
        (s.resolutionStack.length
          ? '<p class="note">Return to: ' + escapeHtml(returnTitle(s.resolutionStack.at(-1))) + '</p>'
          : '') +
        '<h1>' +
        escapeHtml(r.title) +
        '</h1>' +
        (r.type ? '<p>' + escapeHtml(r.type) + '</p>' : '') +
        (r.value ? '<div class="value">' + escapeHtml(r.value) + '</div>' : '') +
        (r.kind === 'explore'
          ? explorationDiagram(
              CATALOG.explore.find((c) => c.id === r!.cardId) || CATALOG.explore.find((c) => c.title === r!.title),
            )
          : '') +
        '<div class="panel instructions">' +
        escapeHtml(
          r.text.replace(' Players resolve the applicable Intruder and Noise effects on the physical board.', ''),
        ) +
        '</div>' +
        ruleReminders(r) +
        '<div class="actions">';
      if (r.kind === 'scanner' && r.matched) html += '<p class="note">Corridor token resolved.</p>';
      if (r.kind === 'attack') html += attackModifiers();
      if (r.kind === 'queen' && r.cardId === 'queen-real-6') html += button('Resolve noise for a Character', 'noise');
      if (r.kind === 'noise' && r.value !== 'Hazard')
        html += button('Resolve a Noise marker · Draw token', 'token:Noise marker');
      if (r.kind === 'event' && r.text.includes('Hazard')) html += button('Resolve Hazard for a Character', 'hazard');
      if (r.kind === 'explore' && !r.entranceResolved) {
        const c = CATALOG.explore.find((c) => c.id === r!.cardId || c.title === r!.title);
        if (c && (c.entrance.includes('Hazard') || c.entrance.includes('Noise roll')))
          html += button(
            c.entrance.includes('Hazard') ? 'Room setup done · Resolve Hazard' : 'Roll Noise',
            'entrance',
            'primary',
          );
      }
      if (r.kind === 'event' && r.bagEffect && !r.bagApplied)
        html += button(
          r.bagEffect === 'queens' ? 'Queen alive · Add Queen tokens' : 'No Queen on map · Add 2 Drones',
          'eventbag',
        );
      if (r.kind === 'token' && !r.pending) html += button('Resolve an Intruder attack', 'attack');
      if (r.pending) html += button('Yes · Activate Queen', 'queenyes') + button('No · Apply alternative', 'queenno');
      if (!r.pending)
        html += button(s.resolutionStack.length ? 'Done · Return' : 'Done · Continue', 'done', 'primary') + '</div>';
      if (['event', 'attack'].includes(r.kind) && !r.reshuffled)
        html +=
          '<p class="note">If instructed by the real effect, reshuffle including this card.</p>' +
          button('Reshuffle ' + r.kind + ' deck', 'shuffle:' + r.kind);
    }
  }

  if (s.page === 'flow') {
    const tasks = [
      [
        'Apply 1 Hit to each Intruder in a burning room. This cannot kill an Intruder except a Larva: no die is rolled.',
        'If the Nest is on fire, destroy 1 Egg.',
      ],
      [
        'Resolve rooms in order, starting at the top-left.',
        'In each room, resolve Intruder attacks from largest to smallest.',
        'Determine the target and resolve each attack before continuing.',
      ],
      [
        'Draw 1 Event card.',
        'Resolve corridor movement, then room movement if shown.',
        'Resolve the main effect, then the secondary effect.',
      ],
      ['Resolve the drawn bag-development token.', 'Resolve any Queen activation required by the result.'],
      [
        'Pass the starting-player token clockwise.',
        'Refill Action hands to 5 cards; Characters with the Body Serious Wound refill to 4.',
        s.round >= LAST_ROUND
          ? 'This was the last round: the game ends.'
          : 'Advance the Round marker to ' +
            (s.round + 1) +
            '.' +
            (s.autodestruction === s.round + 1
              ? ' Autodestruction destroys the Facility and ends the game.'
              : s.lander.status === 'track' && s.lander.round === s.round + 1
                ? ' The Lander arrives: check the Anti-Aircraft system.'
                : ''),
      ],
    ];
    html +=
      '<div class="micro">Round ' +
      s.round +
      '</div><h1>End round</h1><div class="steps">' +
      PHASES.map((x, i) => '<span class="step ' + (i === s.phase ? 'active' : '') + '">' + x + '</span>').join('') +
      '</div><section class="panel"><h2>' +
      PHASES[s.phase!] +
      '</h2>' +
      (s.phase === 2 && s.eventDrawnRound !== s.round && s.lander.status === 'landed'
        ? '<div class="secure-box"><strong>Before drawing: launch the Lander?</strong><p>Any one Character inside may decide to launch. Everyone aboard Escapes and the Lander is removed from the game.</p>' +
          button('Launch the Lander', 'launch') +
          '</div>'
        : '') +
      '<ul class="round-tasks">' +
      tasks[s.phase!].map((t: string) => '<li>' + escapeHtml(t) + '</li>').join('') +
      '</ul>';
    if (s.phase === 1)
      html +=
        '<div class="secure-box"><strong>Secure tokens do not prevent these attacks.</strong><p>The Intruders are already in the room. Other applicable Item or Action effects may still prevent an attack.</p></div>';
    if (s.result) html += button('Resume unresolved draw', 'result', 'primary');
    if (s.phase === 1 && !s.result) html += button('Resolve attack', 'attack');
    if (s.phase === 2)
      html +=
        s.eventDrawnRound === s.round
          ? '<button disabled>Event drawn</button>'
          : button('Draw event', 'draw:event', 'primary');
    html +=
      '</section><div class="actions">' +
      (s.phase === 2 && s.eventDrawnRound !== s.round
        ? '<button disabled>Draw the Event first</button>'
        : button(
            s.phase === 4
              ? s.round >= LAST_ROUND
                ? 'Finish Round ' + s.round + ' → End of the game'
                : 'Finish round → ' + (s.round + 1)
              : 'Step complete → ' + PHASES[s.phase! + 1],
            'next',
            'primary',
          )) +
      '</div><p class="note">Continue when this step is complete.</p>';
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
      '<h1>Session history</h1>' +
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

  return html;
}
