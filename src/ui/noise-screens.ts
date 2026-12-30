import type { GameState, Result } from '../game/types';
import { TOKENS } from '../data/tokens';
import { attackReveal, attackerChoices, larvaAttackReveal } from './attack-screens';
import { button, escapeHtml } from './html';
import { attackModifiers, attackPrevention, returnTitle, ruleReminders, targetingReminder } from './reminders';

export function trackerHTML(value: any) {
  return (
    '<svg class="tracker" viewBox="0 0 200 108" aria-hidden="true"><g class="tracker-grid"><path d="M8 102a92 92 0 0 1 184 0Z"/><path d="M39 102a61 61 0 0 1 122 0M69 102a31 31 0 0 1 62 0M100 102V10M100 102 35 37M100 102l65-65"/></g><path class="tracker-ping" d="M8 102a92 92 0 0 1 184 0"/><g class="tracker-contact"><rect x="' +
    (value === 'Hazard' ? 88 : 84) +
    '" y="32" width="' +
    (value === 'Hazard' ? 24 : 32) +
    '" height="30"/><text x="100" y="55" text-anchor="middle">' +
    (value === 'Hazard' ? '!' : escapeHtml(value)) +
    '</text></g></svg>'
  );
}

export function componentReveal(r: Result) {
  let h = '<h1>' + escapeHtml(r.title) + '</h1>';
  if (r.mode === 'scanner')
    h +=
      '<section class="entrance-effect"><p><strong>Out of Combat.</strong> Discard 1 Noise marker from a chosen corridor on the board. Choose that corridor’s Noise value below.</p><p>Roll the noise die only to check for a match. A match draws an Intruder token for that corridor. A Hazard face does not trigger a room Hazard.</p><div class="actions">' +
      [1, 2, 3, 4].map((n) => button('Value ' + n, 'scanner:' + n, 'primary')).join('') +
      '</div></section>';
  else if (r.mode === 'technical')
    h +=
      '<section class="entrance-effect"><p>Move to any Room in the Facility. No Intruder is placed. Resolve an <strong>Adult attack</strong>; Secure tokens do not prevent it because no Intruder entered the room. Other applicable prevention is handled before drawing. Pay costs on the table before choosing Attack prevented.</p><p>Then make a Noise roll.</p>' +
      (r.used
        ? '<p>Attack and Noise roll resolved.</p>'
        : '<div class="actions">' +
          button('Draw Adult attack → Noise roll', 'technical', 'primary') +
          button('Attack prevented · Roll noise', 'technicalprevent') +
          '</div>') +
      '</section>';
  else
    h +=
      '<p>Choose the effect you are using.</p><div class="actions">' +
      button('Noise Scanner', 'component:scanner', 'primary') +
      button('Technical Corridor Entrance', 'component:technical') +
      '</div><section class="panel"><h2>Exploration exceptions</h2><p>Perimeter Security Device ignores Hazard from all sources during that discovery. Exploring Drone and Exploration Robot skip the entrance effect; any permanent card removal still applies. Exploring Drone does not move your Character.</p></section>' +
      attackPrevention() +
      attackModifiers() +
      '<section class="panel"><h2>Other component effects</h2><p>Alarm Room resolves a chosen Noise marker: use <strong>Resolve noise token</strong>. Move Quietly, Let’s Go! and Tactical Retreat may suppress a Character’s noise roll: do not press Noise roll for that Character.</p><p>Landing Zone, Hibernatorium and Escape Shuttle require a noise roll; check success on the board after resolving it. Nest also requires a noise roll after taking or destroying an Egg.</p><p>Action, Item, Support Equipment, Contamination and Serious Wound decks remain physical. Surgery, Decontamination and Experimental Military Lab affect those physical decks only. The Body wound changes the cleanup Action hand limit to four; apply this individually.</p><p>If playing with the Insider expansion, follow the active Story card for exploration exceptions and Blank-token effects.</p></section>';
  return h + '<div class="actions">' + button('Done · Return', 'done', 'primary') + '</div>';
}

export function noiseTokenReveal(r: Result, state: GameState) {
  const token = TOKENS[r.tokenId!],
    type = token?.type || r.title.replace(/ token.*/, ''),
    activated = type === 'Queen' && (r.queenActivated === true || r.text.startsWith('Activate the Queen:'));
  let instruction = '',
    extra = '';
  if (type === 'Adult' || type === 'Drone') {
    const [adults, drones = 0] = (r.back || token.back).split('+').map(Number);
    instruction =
      'Place ' +
      adults +
      ' Adult' +
      (adults === 1 ? '' : 's') +
      (drones ? ' and ' + drones + ' Drone' + (drones === 1 ? '' : 's') : '') +
      ' in the corridor.';
  } else if (type === 'Larva') instruction = 'Place 1 Larva in the corridor.';
  else if (type === 'Blank') {
    instruction = 'No Intruders are placed.';
    extra =
      '<p class="queen-instructions">' +
      escapeHtml(r.text.replace(/\s*Blank returned to the bag\./, '').trim()) +
      '</p>';
  } else if (type === 'Queen') {
    if (r.queenInstruction || r.pending) {
      instruction = 'Activate the Queen if she is on the map. Otherwise, place her in this corridor.';
      extra =
        '<p class="queen-instructions">When activating: attack a Character in her room if possible. Otherwise, move her once toward the closest Character. If she enters a room with Characters, resolve her incoming attack.</p>';
    } else if (activated) {
      instruction = 'Activate the Queen.';
      extra =
        '<p class="queen-instructions">Attack a Character in her room if possible. Otherwise, move her once toward the closest Character.</p>';
    } else
      instruction =
        r.queenActivated === false || r.text.startsWith('Place the Queen')
          ? 'Place the Queen in the corridor.'
          : 'Place 1 Drone in the corridor.';
  }
  let h =
    (state.resolutionStack.length
      ? '<p class="note">Return to: ' + escapeHtml(returnTitle(state.resolutionStack.at(-1))) + '</p>'
      : '') +
    '<h1 class="noise-token-title">Resolve noise token</h1><section class="noise-token-effect' +
    (type === 'Blank' ? '' : ' danger') +
    '"><p class="token-label">' +
    escapeHtml(type) +
    ' token</p><p class="placement">' +
    escapeHtml(instruction) +
    '</p>' +
    extra +
    '</section>';
  if (r.pending)
    h +=
      '<div class="actions">' +
      button('On map · Activate Queen', 'queenyes', 'primary') +
      button('Not on map · Place Queen', 'queenno') +
      '</div>';
  else {
    if (activated || r.queenInstruction)
      h +=
        targetingReminder() +
        '<div class="actions">' +
        button('Resolve Queen attack, if needed', 'typedhazard:Queen') +
        '</div>';
    h +=
      '<p class="note">Remove the Noise marker from this corridor.</p><div class="actions">' +
      button(state.resolutionStack.length ? 'Done · Return' : 'Done', 'done', 'primary') +
      '</div>';
  }
  if (type !== 'Blank' && r.type === 'Noise marker')
    h +=
      '<p class="note">Remove any Noise marker when Intruders enter or are placed in the corridor. If models are unavailable, place as many as possible and ignore the remainder.</p>';
  if (type !== 'Blank')
    h +=
      '<details class="exploration-rules"><summary>Rules reminder</summary>' +
      ruleReminders(r) +
      (activated
        ? '<p>If the Queen moves into a room with Characters, resolve her incoming attack.</p>'
        : '<p>Placing Intruders in a corridor does not trigger an attack.</p>') +
      '</details>';
  return h;
}

export function hazardTokenReveal(r: Result, state: GameState) {
  const type = TOKENS[r.tokenId!]?.type,
    activated = type === 'Queen' && (r.queenActivated === true || r.text.startsWith('Activate the Queen:'));
  const placedQueen =
    type === 'Queen' && (r.queenInstruction || r.queenActivated === false || r.text.startsWith('Place the Queen'));
  const attacker = type === 'Queen' ? (activated || placedQueen ? 'Queen' : 'Drone') : type;
  let h = noiseTokenReveal(r, state)
    .replace('Resolve noise token', 'Resolve Hazard')
    .replaceAll('in the corridor.', 'in the room.')
    .replaceAll('in this corridor.', 'in this room.')
    .replace('<p class="note">Remove the Noise marker from this corridor.</p>', '')
    .replace('<p>Placing Intruders in a corridor does not trigger an attack.</p>', '')
    .replace(button('Resolve Queen attack, if needed', 'typedhazard:Queen'), '');
  if (type === 'Adult' || type === 'Drone')
    h = h.replace(/Place \d+ Adults?(?: and \d+ Drones?)? in the room\./, 'Place 1 ' + type + ' in the room.');
  if (type !== 'Blank' && !r.pending) {
    const secure =
      '<div class="secure-box"><strong>Secure tokens prevent incoming attacks.</strong><p>Each Secure token prevents 1 incoming attack and is discarded. ' +
      (activated ? 'They do not prevent the Queen’s attack if she was already in the room. ' : '') +
      'Do not draw an Attack card for a prevented attack.</p></div>';
    h = h.replace(
      '</section>',
      '</section>' +
        secure +
        '<p class="note">If there are too few models, place as many as available and ignore the remainder.</p><p class="note">Movement-only prevention, such as Duck And Cover’s movement effect, does not prevent an attack caused by this Hazard.</p>',
    );
    const note = activated
      ? 'If the Queen is already in a room with a Character, she attacks there. Otherwise, move her once toward the closest Character. If she enters a room with Characters, she attempts an incoming attack.'
      : 'If Characters are in the room, the placed Intruder attempts 1 attack.';
    const attack =
      attacker === 'Larva'
        ? '<section class="attack-branch"><h2 class="attack-condition">Larva attack · if not prevented</h2><p>No Attack card is drawn.</p><ol class="entrance-steps"><li>Gain 1 Contamination in your discard pile.</li><li>Place the attacking Larva on your Character board. If a Larva is already there, discard the attacking Larva instead.</li></ol></section>'
        : button('Resolve attack for ' + attacker + ', if needed', 'typedhazard:' + attacker, 'primary');
    h = h.replace('<div class="actions">', '<p>' + note + '</p><div class="actions">' + attack);
  }
  return h;
}

export function inlineResultHTML(r: Result, state: GameState) {
  let html =
    r.kind === 'attack'
      ? attackReveal(r, { ...state, resolutionStack: [] })
      : r.kind === 'larva'
        ? larvaAttackReveal(state)
        : r.type === 'Hazard'
          ? hazardTokenReveal(r, { ...state, resolutionStack: [] })
          : noiseTokenReveal(r, { ...state, resolutionStack: [] });
  return html
    .replace(/<button[^>]*data-a="done"[^>]*>.*?<\/button>/g, '')
    .replace(/<details class="exploration-rules attack-controls">[\s\S]*?<\/details>/g, '');
}

export function inlineNoiseReveal(r: Result, state: GameState) {
  let h =
    r.value === 'Hazard'
      ? '<h1>Noise roll</h1><div class="value' +
        (r.ignoreHazard ? '' : ' danger') +
        '">Hazard</div>' +
        (r.ignoreHazard
          ? '<p>Hazard ignored by Perimeter Security Device.</p>'
          : !r.flowSteps.length
            ? '<p>Resolve Hazard in your room.</p><div class="actions">' +
              button('Draw Hazard token', 'inlinehazard', 'primary') +
              '</div>'
            : '')
      : noiseRollReveal(r, state).replace(/<button[^>]*data-a="done"[^>]*>.*?<\/button>/g, '');
  if (r.selectInlineAttacker)
    h +=
      '<section class="inline-noise-step"><h2>Choose attacking Intruder</h2>' +
      attackerChoices(r.inlineAttackType, true) +
      '</section>';
  r.flowSteps.forEach((step: Result, index: number) => {
    let result = inlineResultHTML(step, state);
    if (step.inlineAttack) result = result.replace(/<button[^>]*data-a="typedhazard:[^"]+"[^>]*>.*?<\/button>/g, '');
    else
      result = result.replace(
        /data-a="typedhazard:([^"]+)"/g,
        (_, type) => 'data-a="inlineattack:' + type + ':' + index + '"',
      );
    h +=
      '<section class="inline-noise-step">' +
      result +
      (step.inlineAttack
        ? '<div class="inline-attack-result">' + inlineResultHTML(step.inlineAttack, state) + '</div>'
        : '') +
      '</section>';
  });
  return h + '<div class="actions">' + button('Noise resolved · Return', 'done', 'primary') + '</div>';
}

export function noiseRollReveal(r: Result, state: GameState) {
  let h =
    '<div class="noise-roll-content"><div class="noise-roll-heading"><h1>Noise roll</h1><div class="value">' +
    escapeHtml(r.value) +
    '</div>' +
    trackerHTML(r.value) +
    '</div><p class="noise-intro">For each adjacent corridor numbered <strong>' +
    escapeHtml(r.value) +
    '</strong>, in this order. No match: nothing happens.</p><div class="noise-corridor-steps">';
  h +=
    '<section class="noise-corridor-step"><h2>1. Intruders in the corridor</h2><p class="noise-main">Move the largest Intruder into your room. The others stay.</p><p>It attacks the Character who rolled or, if that is not possible, the first in turn order in that room. Discard 1 Secure token there to prevent it: draw no card. Larvae use their special attack.</p><div class="actions">' +
    button('Resolve Intruder attack', 'attack', 'primary') +
    '</div></section>';
  h +=
    '<section class="noise-corridor-step"><h2>2. Noise marker in the corridor</h2><p class="noise-main">Remove the marker and draw from the bag.</p><div class="actions">' +
    button('Draw from bag', 'token:Noise marker', 'primary') +
    '</div><p>Placed Intruders stay in the corridor and do not attack.</p></section>';
  h +=
    '<section class="noise-corridor-step"><h2>3. Empty corridor without Noise</h2><p class="noise-main">Place 1 Noise marker.</p><p>Only if there was no marker and no Intruders remain. Do not replace a marker resolved in step 2.</p></section></div><div class="actions">' +
    button('Done', 'done', 'primary') +
    '</div></div>';
  return h;
}

export function hazardRollReveal(r: Result, state: GameState) {
  return (
    '<div class="noise-roll-heading"><h1>' +
    (r.physicalDie ? 'Resolve Hazard' : 'Noise roll') +
    '</h1><div class="value' +
    (r.ignoreHazard ? '' : ' danger') +
    '">Hazard</div>' +
    (r.physicalDie ? '' : trackerHTML('Hazard')) +
    '</div><p>' +
    escapeHtml(
      r.ignoreHazard
        ? 'Hazard ignored by Perimeter Security Device.'
        : 'Draw an Intruder token and resolve it in your room.',
    ) +
    '</p><div class="actions">' +
    (r.ignoreHazard
      ? ''
      : r.hazardTokenDrawn
        ? '<button disabled>Hazard token resolved</button>'
        : button('Draw Hazard token', 'hazard', 'primary')) +
    button('Done · Return', 'done') +
    '</div>'
  );
}
