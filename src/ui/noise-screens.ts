import type { GameState, Result } from '../game/types';
import { TOKENS } from '../data/tokens';
import { attackReveal, attackerChoices, larvaAttackReveal } from './attack-screens';
import { button, escapeHtml } from './html';
import { consoleHTML, contactsFor, radarHTML } from './radar';
import { returnTitle, ruleReminders, targetingReminder } from './reminders';

/** Keeps the Intruders on the radar, in the corridor that was rolled if there was a roll. */
export function tokenRadar(r: Result, state: GameState, scanning = false) {
  const contacts = contactsFor(r),
    roll = state.resolutionStack.at(-1)?.result;
  return radarHTML({
    contacts,
    scanning,
    corridor: contacts.where === 'room' ? undefined : (roll?.kind === 'noise' && roll.value) || '',
    alarm: contacts.where === 'room' && (scanning || contacts.count > 0),
  });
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

export function noiseRollReveal(r: Result, _state: GameState) {
  const corridor = 'corridor ' + escapeHtml(r.value),
    choice = (title: string, text: string, action: string) =>
      '<button class="choice" data-a="' + action + '"><b>' + title + '</b><small>' + text + '</small></button>';
  return consoleHTML(
    radarHTML({ corridor: r.value }),
    '<h1>Corridor ' +
      escapeHtml(r.value) +
      '</h1><p>What is in the adjacent ' +
      corridor +
      '?</p><div class="choices">' +
      choice('Intruders', 'The largest moves into your room and attacks. The others stay.', 'attack') +
      choice('Noise marker', 'Remove it and draw from the bag.', 'token:Noise marker') +
      choice('Nothing', 'Place 1 Noise marker. Also when no Intruders are left.', 'done') +
      '</div><div class="actions">' +
      button('No ' + corridor + ' here · Done', 'done') +
      '</div><details class="exploration-rules"><summary>Rules reminder</summary><p>More than one ' +
      corridor +
      ': resolve those with Intruders first, then Noise markers, then empty ones.</p><p>The Intruder attacks the Character who rolled or, if that is not possible, the first in turn order in that room. Discard 1 Secure token there to prevent it: draw no card. Larvae use their special attack.</p><p>Intruders placed from the bag stay in the corridor and do not attack. Do not replace a Noise marker that you just resolved.</p></details>',
  );
}

export function hazardRollReveal(r: Result, _state: GameState) {
  return consoleHTML(
    radarHTML({ alarm: !r.ignoreHazard }),
    '<h1' +
      (r.ignoreHazard ? '' : ' class="danger"') +
      '>Hazard</h1><p>' +
      (r.ignoreHazard
        ? 'Hazard ignored by Perimeter Security Device.'
        : 'Draw an Intruder token and resolve it in your room.') +
      '</p><div class="actions">' +
      (r.ignoreHazard ? '' : button('Draw from bag', 'hazard', 'primary')) +
      button('Done · Return', 'done') +
      '</div>',
  );
}
