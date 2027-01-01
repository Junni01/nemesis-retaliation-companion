import type { GameState, Result } from '../game/types';
import { CATALOG } from '../data/catalog';
import { TOKENS } from '../data/tokens';
import { explorationDiagram } from './diagram';
import { button, escapeHtml } from './html';
import { ARROW } from './pictures';
import { cosine, hexagon, pathHTML, Pixels, sine } from './pixels';
import { helpHTML, markerLimitNote, rule, ruleReminders, targetingReminder } from './reminders';
import { autodestructionLabel } from './round-track';

const PLACEMENT =
  '<p>Align the diagram with the map. Do not place corridors outside the facility or leading into an existing room. Place corridor door slots toward the new room.</p><p><strong>If a corridor already has a Noise marker, leave it as it is. Do not add another marker and do not draw an Intruder token for this placement.</strong></p><p>A room holds at most 3 Secure tokens. You cannot Secure a room containing an Intruder.</p><p>Skip entrance effects only when explicitly instructed. Close only doors touching this room.</p>';

export function explorationReveal(r: Result) {
  const card = CATALOG.explore.find((c) => c.id === r.cardId || c.title === r.title);
  if (!card) return '';
  const hazard = card.entrance.includes('Hazard'),
    needsResolution = hazard || card.entrance.includes('Noise roll');
  return (
    '<h1>' +
    (card.roomType === 'ABC' ? 'Place A/B/C room' : 'Place a “?” room') +
    '</h1>' +
    (card.roomType === 'ABC' ? '<p class="room-instruction">Match your current section.</p>' : '') +
    '<div class="exploration-content"><div class="exploration-setup">' +
    explorationDiagram(card) +
    '</div><div class="exploration-effects"><div class="secure-box">Moving cautiously: place <strong>1 Secure token</strong> first.</div><section class="entrance-effect" aria-label="On entry"><div class="entrance-heading">On entry' +
    (r.entranceResolved ? '<span class="resolved-badge">Resolved</span>' : '') +
    '</div><ol class="entrance-steps">' +
    card.entrance
      .replace(/Remove this card from the game\.?/gi, '')
      .split(/\.\s+/)
      .map((t) =>
        t
          .replace(/^Then,\s*/, '')
          .replace(/\.\s*$/, '')
          .trim(),
      )
      .filter(Boolean)
      .map((t) => '<li>' + escapeHtml(t[0].toUpperCase() + t.slice(1)) + '</li>')
      .join('') +
    '</ol>' +
    (needsResolution && !r.entranceResolved
      ? '<div class="actions">' +
        button(hazard ? 'Room placed · Proximity alert' : 'Scan corridors', 'entrance', 'primary') +
        '</div>'
      : '') +
    '</section></div></div><div class="actions">' +
    button('Acknowledged', 'done', needsResolution && !r.entranceResolved ? '' : 'primary') +
    '</div>' +
    helpHTML(
      rule(
        'Item exceptions',
        '<p><strong>Perimeter Security Device:</strong> Ignore Hazard results from all sources while discovering this room. Resolve any other effects normally.</p><p><strong>Exploring Drone or Exploration Robot:</strong> Skip the entrance effect. Choose Acknowledged instead of resolving it.</p>',
      ),
      markerLimitNote(card.roomMarkers.map((x) => x + ' marker').join()),
      rule('Placing the room', PLACEMENT),
      ruleReminders(r),
    )
  );
}

/** A corridor tile seen from above, this much smaller on every side. */
const corridor = (inset: number): [number, number][] => {
  const end = 34.2 - inset,
    narrow = 11.2 - inset,
    wide = 16.2 - inset;
  const side: [number, number][] = [
    [-end, -narrow],
    [-15, -narrow],
    [-11, -wide],
    [11, -wide],
    [15, -narrow],
    [end, -narrow],
  ];
  return [...side, ...side.map(([x, y]): [number, number] => [-x, -y])];
};

/** A room or a corridor on a grid of 72 blocks: thick bright walls around a dim floor. */
export function movementGlyph(kind: string, orientation = 'horizontal') {
  // Corridors leave a room through its sides, and those are 60 degrees apart.
  const angle = orientation === 'northeast–southwest' ? -60 : orientation === 'northwest–southeast' ? 60 : 0;
  const label = kind === 'room' ? 'Room' : orientation + ' corridor';
  const shape = (inset: number) =>
    kind === 'room'
      ? hexagon(34.2 - inset * 1.15, 35.5, 35.5)
      : corridor(inset).map(
          ([x, y]) => [35.5 + x * cosine(angle) - y * sine(angle), 35.5 + x * sine(angle) + y * cosine(angle)] as const,
        );
  return (
    '<svg class="movement-glyph" viewBox="0 0 72 72" role="img" aria-label="' +
    escapeHtml(label) +
    '"><title>' +
    escapeHtml(label) +
    '</title>' +
    pathHTML(new Pixels().fill(shape(6)), 'floor') +
    pathHTML(new Pixels().fill(shape(0)).cut(shape(3.2))) +
    '</svg>'
  );
}

export function eventEffectActions(text: string) {
  let h = '';
  if (/Noise roll/i.test(text)) h += button('Scan corridors', 'noise', 'primary');
  if (/resolve.*Noise marker/i.test(text)) h += button('Investigate signal', 'token:Noise marker', 'primary');
  if (text.includes('Hazard')) h += button('Proximity alert', 'hazard', 'primary');
  return h ? '<div class="actions">' + h + '</div>' : '';
}

export function eventReveal(r: Result, state: GameState) {
  const card = CATALOG.event.find((c) => c.id === r.cardId || c.title === r.title);
  if (!card) return '';
  const moves = !card.noMovement,
    rooms = card.roomMovement;
  const orientations = card.movementDirections;
  let h = '<h1>' + escapeHtml(card.title) + '</h1><div class="event-layout"><div class="event-moves">';
  if (moves) {
    h +=
      '<div class="event-movement"><section class="movement-step"><div class="movement-step-heading"><span class="step-number">1</span><h2>Corridors</h2></div><div class="movement-route">' +
      orientations.map((o) => movementGlyph('corridor', o)).join('') +
      '<span class="move-arrow" aria-label="moves into">' +
      ARROW +
      '</span>' +
      movementGlyph('room') +
      '</div><p>Move Intruders in these corridors toward their target, row by row from the top-left.</p><p class="movement-critical">Into an occupied room: only the largest from each corridor enters. It attacks once.</p><div class="actions">' +
      button('Hostile attacks', 'attack') +
      '</div></section>';
    if (rooms)
      h +=
        '<section class="movement-step"><div class="movement-step-heading"><span class="step-number">2</span><h2>Rooms</h2></div><div class="movement-route">' +
        movementGlyph('room') +
        '<span class="move-arrow" aria-label="moves into">' +
        ARROW +
        '</span>' +
        '<span class="room-destinations">' +
        ['northwest–southeast', 'horizontal', 'northeast–southwest'].map((o) => movementGlyph('corridor', o)).join('') +
        '</span></div><p>Then move Intruders from rooms into the next corridor toward their target.</p><p class="movement-critical">Those in a room with a Character stay.</p></section>';
    h += '</div>';
  } else h += '<div class="no-movement">No Intruders move.</div>';
  h +=
    '</div><div class="event-effects"><section class="event-effect"><div class="micro">Then</div><p class="event-effect-copy">' +
    escapeHtml(card.main) +
    '</p>' +
    eventEffectActions(card.main);
  if (/Activate the Autodestruction/.test(card.main))
    h +=
      '<div class="actions">' +
      (state.autodestruction === null
        ? button('Arm Autodestruction', 'autodestruct:on')
        : '<span class="resolved-badge">Autodestruction: ' + autodestructionLabel(state) + '</span>') +
      '</div>';
  if (r.bagEffect === 'queens' && !state.decks.queen.length && !r.bagApplied)
    h += '<p class="note"><strong>The Queen is dead:</strong> no tokens are added.</p>';
  else if (r.bagEffect)
    h +=
      '<div class="actions">' +
      (r.bagApplied
        ? '<span class="resolved-badge">Bag effect applied</span>'
        : button(
            r.bagEffect === 'queens' ? 'Queen alive · Add Queen tokens' : 'No Queen on map · Add 2 Drones',
            'eventbag',
            'primary',
          )) +
      '</div>';
  h +=
    '</section><section class="event-effect"><div class="micro">Finally</div><p class="event-effect-copy">' +
    escapeHtml(card.secondary) +
    '</p>' +
    eventEffectActions(card.secondary);
  h +=
    '</section><div class="actions">' +
    button('Acknowledged', 'done', 'primary') +
    '</div></div></div>' +
    helpHTML(moves ? targetingReminder() : '', markerLimitNote(card.main + card.secondary), ruleReminders(r));
  return h;
}

export function bagDevelopmentReveal(r: Result, state: GameState) {
  const drawn = TOKENS[r.tokenId!],
    type = drawn?.type || r.title.replace(' token', '');
  const boardAction = r.text.startsWith('Activate the Queen:');
  const format = (t: string) =>
    escapeHtml(t)
      .replace(/(\d+ (?:Adult|Drone|Larva|Queen) token(?:\(s\)|s)?)/g, '<strong>$1</strong>')
      .replace(/token\(s\)/g, 'tokens');
  let h =
    '<h1>Nest activity</h1><div class="bag-drawn"><span>Found</span><strong>' + escapeHtml(type) + '</strong></div>';
  if (r.pending) {
    h +=
      '<section class="bag-outcome"><h2>Is the Queen on the map?</h2><div class="actions">' +
      button('On map · Activate Queen', 'queenyes', 'primary') +
      button('Not on map · Add 2 Larvae', 'queenno') +
      '</div></section>';
  } else {
    let text = r.text
      .replace(
        'Remove this Queen token from the game; it does not return to the reserve.',
        'The drawn Queen token was removed from the game, not returned to the reserve.',
      )
      .replace(' Resolve targeting.', '');
    const points = text
      .split(/(?<=[.!?])\s+/)
      .map((x) => x.trim())
      .filter(Boolean);
    h +=
      '<section class="bag-outcome"><ul class="bag-results">' +
      points.map((x) => '<li>' + format(x) + '</li>').join('') +
      '</ul></section>';
    if (boardAction)
      h +=
        '<div class="actions">' +
        button('Queen attacks', 'typedhazard:Queen') +
        '</div>' +
        helpHTML(targetingReminder());
  }
  h += '<div class="bag-status"><strong>' + state.bag.length + '</strong> tokens in the bag</div>';
  if (!r.pending) h += '<div class="actions">' + button('Acknowledged', 'done', 'primary') + '</div>';
  return h;
}

export function queenHealthReveal(r: Result, state: GameState) {
  const card = CATALOG.queen.find((c) => c.id === r.cardId);
  if (!card) return '<p>' + escapeHtml(r.text) + '</p>' + button('Acknowledged', 'done');
  const left = state.decks.queen.length,
    dead = left === 0;
  let h =
    '<h1>' +
    (dead ? 'The Queen is dead' : 'She is alive · ' + left + '/' + CATALOG.queen.length) +
    '</h1><section class="noise-token-effect"><p class="placement">' +
    escapeHtml(card.effect === 'tokens' ? 'All available Queen tokens added to the bag.' : card.text) +
    '</p></section>' +
    (dead ? '<p>Resolve this effect, then remove her model. From now on, use the Queen-dead Intruder rules.</p>' : '') +
    '<div class="secure-box"><strong>Reset her Hits track to 0.</strong></div>';
  let actions = '';
  const help: string[] = [];
  if (card.effect === 'repel') {
    help.push(
      rule(
        'Repelling the Queen',
        '<ol><li>Move the Queen away from the Character who drew this card.</li><li>From the same room: that Character chooses the corridor she moves into. From an adjacent corridor: move her away from that Character.</li><li>If farther away, move her to the room or corridor with the lowest ID number.</li></ol><p>A closed Door is destroyed instead of moving through it. She cannot be repelled beyond the visible map; she stays where she is.</p><p>If she enters a room with Characters, she attempts an attack against the Character first in turn order there. Secure tokens may prevent this incoming attack.</p>',
      ),
    );
    if (!dead) actions = button('Queen attacks', 'typedhazard:Queen');
  } else if (card.effect === 'activate') {
    help.push(
      rule(
        'Activating the Queen',
        '<p>If a Character is in her room, the Queen attacks. Otherwise, move her once toward the closest Character. If she enters a room with Characters, resolve her incoming attack.</p><p>Break targeting ties in favor of the Character triggering the effect, then turn order. Secure tokens prevent incoming attacks, not attacks by a Queen already in the room.</p>',
      ),
      targetingReminder(),
    );
    if (!dead) actions = button('Queen attacks', 'typedhazard:Queen');
  } else if (card.effect === 'pool')
    help.push(
      rule(
        'Return to pool',
        '<p>Return the Queen model to the Intruder pool. Do not place her in a corridor or another room.</p>',
      ),
    );
  else if (card.effect === 'noise') {
    help.push(
      rule(
        'Noise rolls',
        '<p>Each Character in the Queen’s room makes a separate Noise roll. Resolve each roll fully before proceeding to the next Character.</p>',
      ),
    );
    actions = button('Scan corridors', 'noise', 'primary');
  } else if (card.effect === 'draw')
    help.push(
      rule('Action cards', '<p>Each Character in the Queen’s room draws 2 cards from their own Action deck.</p>'),
    );
  else if (card.effect === 'malfunction')
    help.push(
      rule('Malfunction marker', '<p>Place the Malfunction marker in the room occupied by the Queen.</p>'),
      markerLimitNote('Malfunction marker'),
    );
  return (
    h + '<div class="actions">' + actions + button('Acknowledged', 'done', 'primary') + '</div>' + helpHTML(...help)
  );
}
