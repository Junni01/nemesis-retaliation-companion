import type { Result } from '../game/types';
import { TOKENS } from '../data/tokens';
import { attackReveal, attackerChoices, larvaAttackReveal, larvaAttackSteps } from './attack-screens';
import { button, escapeHtml } from './html';
import { consoleHTML, contactsFor, radarHTML } from './radar';
import { helpHTML, rule, ruleReminders, targetingReminder } from './reminders';

/** Keeps the Intruders on the radar. */
export function tokenRadar(r: Result, scanning = false) {
  const contacts = contactsFor(r);
  return radarHTML({
    contacts,
    scanning,
    alarm: contacts.where === 'room' && (scanning || contacts.count > 0),
  });
}

/** One token from the bag: what appears, and where. */
function tokenReveal(r: Result, where: 'corridor' | 'room') {
  const token = TOKENS[r.tokenId!],
    type = token?.type || r.title.replace(/ token.*/, ''),
    room = where === 'room',
    activated = type === 'Queen' && (r.queenActivated === true || r.text.startsWith('Activate the Queen:')),
    undecided = type === 'Queen' && !!(r.queenInstruction || r.pending),
    placedQueen = type === 'Queen' && (r.queenActivated === false || r.text.startsWith('Place the Queen')),
    place = (what: string) => 'Place ' + what + ' in the ' + where + '.';
  let instruction = '',
    extra = '';
  if (type === 'Blank') {
    instruction = 'No Intruders are placed.';
    extra = r.text.replace(/\s*Blank returned to the bag\./, '').trim();
  } else if (undecided) {
    instruction = 'Activate the Queen if she is on the map. Otherwise, place her in this ' + where + '.';
    extra =
      'Activate: she attacks a Character in her room. If there is none, move her once toward the closest Character. She attacks if she enters a room with Characters.';
  } else if (activated) {
    instruction = 'Activate the Queen.';
    extra =
      'She attacks a Character in her room. If there is none, move her once toward the closest Character. She attacks if she enters a room with Characters.';
  } else if (placedQueen) instruction = place('the Queen');
  else if (type === 'Queen') instruction = place('1 Drone');
  else if (room || type === 'Larva') instruction = place('1 ' + type);
  else {
    const [adults, drones = 0] = (r.back || token.back).split('+').map(Number);
    instruction = place(
      adults +
        ' Adult' +
        (adults === 1 ? '' : 's') +
        (drones ? ' and ' + drones + ' Drone' + (drones === 1 ? '' : 's') : ''),
    );
  }
  const blank = type === 'Blank',
    attacker = type === 'Queen' ? (activated || placedQueen || undecided ? 'Queen' : 'Drone') : type;
  let h =
    '<h1>' +
    (blank ? 'No contact' : 'Contact') +
    '</h1><section class="noise-token-effect' +
    (blank ? '' : ' danger') +
    '"><p class="placement">' +
    escapeHtml(instruction) +
    '</p>' +
    (extra ? '<p class="queen-instructions">' + escapeHtml(extra) + '</p>' : '') +
    '</section>';
  if (r.pending)
    h +=
      '<div class="actions">' +
      button('On map · Activate Queen', 'queenyes', 'primary') +
      button('Not on map · Place Queen', 'queenno') +
      '</div>';
  else if (room) {
    if (!blank && !activated) h += '<p class="note">If Characters are there, it attacks once.</p>';
    if (!blank)
      h +=
        attacker === 'Larva'
          ? '<h2>If it attacks</h2>' + larvaAttackSteps
          : '<div class="actions">' + button(attacker + ' attacks', 'typedhazard:' + attacker, 'primary') + '</div>';
    h += '<div class="actions">' + button('Acknowledged', 'done', blank ? 'primary' : '') + '</div>';
  } else
    h +=
      '<p class="note">Remove the Noise marker from this corridor.</p><div class="actions">' +
      (activated || undecided ? button('Queen attacks', 'typedhazard:Queen') : '') +
      button('Acknowledged', 'done', 'primary') +
      '</div>';
  if (blank) return h;
  return (
    h +
    helpHTML(
      activated || undecided ? targetingReminder() : '',
      room
        ? rule(
            'Secure tokens prevent incoming attacks',
            '<p>Each Secure token prevents 1 incoming attack and is discarded. ' +
              (activated || undecided
                ? 'They do not prevent the Queen’s attack if she was already in the room. '
                : '') +
              'Do not draw an Attack card for a prevented attack.</p><p>Movement-only prevention, such as Duck And Cover’s movement effect, does not prevent an attack caused by this Hazard.</p>',
          )
        : rule(
            'Intruders in a corridor',
            '<p>Placing Intruders in a corridor does not trigger an attack.</p><p>Remove any Noise marker when Intruders enter or are placed in the corridor.</p>',
          ),
      rule('Too few models', '<p>Place as many as available and ignore the remainder.</p>'),
      ruleReminders(r),
    )
  );
}

export const noiseTokenReveal = (r: Result) => tokenReveal(r, 'corridor');
export const hazardTokenReveal = (r: Result) => tokenReveal(r, 'room');

export function inlineResultHTML(r: Result) {
  const html =
    r.kind === 'attack'
      ? attackReveal(r)
      : r.kind === 'larva'
        ? larvaAttackReveal()
        : r.type === 'Hazard'
          ? hazardTokenReveal(r)
          : noiseTokenReveal(r);
  return html
    .replace(/<button[^>]*data-a="done"[^>]*>.*?<\/button>/g, '')
    .replace(/<details class="exploration-rules attack-controls">[\s\S]*?<\/details>/g, '');
}

export function inlineNoiseReveal(r: Result) {
  let h =
    r.value === 'Hazard'
      ? '<h1>Proximity alert</h1>' +
        (r.ignoreHazard
          ? '<p>Blocked by the Perimeter Security Device.</p>'
          : !r.flowSteps.length
            ? '<div class="actions">' + button('Scan your room', 'inlinehazard', 'primary') + '</div>'
            : '')
      : noiseRollReveal(r).replace(/<button[^>]*data-a="done"[^>]*>.*?<\/button>/g, '');
  if (r.selectInlineAttacker)
    h +=
      '<section class="inline-noise-step"><h2>Identify hostile</h2>' +
      attackerChoices(r.inlineAttackType, true) +
      '</section>';
  r.flowSteps.forEach((step: Result, index: number) => {
    let result = inlineResultHTML(step);
    if (step.inlineAttack) result = result.replace(/<button[^>]*data-a="typedhazard:[^"]+"[^>]*>.*?<\/button>/g, '');
    else
      result = result.replace(
        /data-a="typedhazard:([^"]+)"/g,
        (_, type) => 'data-a="inlineattack:' + type + ':' + index + '"',
      );
    h +=
      '<section class="inline-noise-step">' +
      result +
      (step.inlineAttack ? '<div class="inline-attack-result">' + inlineResultHTML(step.inlineAttack) + '</div>' : '') +
      '</section>';
  });
  return h + '<div class="actions">' + button('Acknowledged', 'done', 'primary') + '</div>';
}

export function noiseRollReveal(r: Result) {
  const corridor = 'corridor ' + escapeHtml(r.value),
    choice = (title: string, text: string, action: string) =>
      '<button class="choice" data-a="' + action + '"><b>' + title + '</b><small>' + text + '</small></button>';
  return consoleHTML(
    radarHTML({}),
    '<h1>Signal in ' +
      corridor +
      '</h1><div class="choices">' +
      choice('Hostiles', 'The largest enters your room and attacks.', 'attack') +
      choice('Known signal', 'Remove the Noise marker and look closer.', 'token:Noise marker') +
      '</div><p class="note"><strong>No visual:</strong> place 1 Noise marker.</p><div class="actions">' +
      button('Acknowledged', 'done', 'primary') +
      '</div>' +
      helpHTML(
        rule(
          'Noise roll',
          '<p>Resolve each adjacent ' +
            corridor +
            '. <strong>Hostiles:</strong> Intruders are there. <strong>Known signal:</strong> a Noise marker is there. <strong>No visual:</strong> neither, also when no Intruders are left.</p><p>More than one ' +
            corridor +
            ': resolve those with Intruders first, then Noise markers, then empty ones.</p><p>The other Intruders stay in the corridor. The Intruder attacks the Character who rolled or, if that is not possible, the first in turn order in that room. Discard 1 Secure token there to prevent it: draw no card. Larvae use their special attack.</p><p>Intruders placed from the bag stay in the corridor and do not attack. Do not replace a Noise marker that you just resolved.</p>',
        ),
      ),
  );
}

export function hazardRollReveal(r: Result) {
  return consoleHTML(
    radarHTML({ alarm: !r.ignoreHazard }),
    '<h1' +
      (r.ignoreHazard ? '' : ' class="danger"') +
      '>Proximity alert</h1>' +
      (r.ignoreHazard ? '<p>Blocked by the Perimeter Security Device.</p>' : '') +
      '<div class="actions">' +
      (r.ignoreHazard ? '' : button('Scan your room', 'hazard', 'primary')) +
      button(r.ignoreHazard ? 'Acknowledged' : 'Cancel alert', 'done', r.ignoreHazard ? 'primary' : '') +
      '</div>',
  );
}
