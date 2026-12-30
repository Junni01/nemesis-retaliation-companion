import type { GameState, Result } from '../game/types';
import { CATALOG } from '../data/catalog';
import { TOKENS } from '../data/tokens';
import { explorationDiagram } from './diagram';
import { button, escapeHtml } from './html';
import { markerLimitNote, returnTitle, ruleReminders, targetingReminder } from './reminders';
import { autodestructionLabel } from './round-track';

export function explorationReveal(r: Result, state: GameState) {
  const card = CATALOG.explore.find((c) => c.id === r.cardId || c.title === r.title);
  if (!card) return '';
  const title = card.roomType === 'ABC' ? 'Place A/B/C room' : 'Place a “?” room';
  const needsResolution = card.entrance.includes('Hazard') || card.entrance.includes('Noise roll');
  const returnNote = state.resolutionStack.length
    ? '<p class="note">Return to: ' + escapeHtml(returnTitle(state.resolutionStack.at(-1))) + '</p>'
    : '';
  let h =
    returnNote +
    '<div class="micro">Exploration</div><h1>' +
    escapeHtml(title) +
    '</h1>' +
    (card.roomType === 'ABC'
      ? '<p class="room-instruction">Use the room type matching your current section.</p>'
      : '') +
    '<div class="exploration-content"><div class="exploration-setup">' +
    explorationDiagram(card) +
    '</div><div class="exploration-effects"><div class="secure-box">If moving cautiously, place <strong>1 Secure token</strong> in the room before resolving the entrance effect.</div>';
  h +=
    '<section class="entrance-effect" aria-label="Entrance effect"><div class="entrance-heading">Entrance effect' +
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
    '</ol>';

  h +=
    '<details class="item-reminder"><summary>Item exceptions</summary><p><strong>Perimeter Security Device:</strong> Ignore Hazard results from all sources while discovering this room. Resolve any other effects normally.</p><p><strong>Exploring Drone or Exploration Robot:</strong> Skip the entrance effect. Choose Done instead of resolving it.</p></details>';
  if (needsResolution && !r.entranceResolved)
    h +=
      '<div class="actions">' +
      button(
        card.entrance.includes('Hazard') ? 'Room setup done · Resolve Hazard' : 'Roll Noise',
        'entrance',
        'primary',
      ) +
      '</div>';
  h +=
    '</section></div></div><div class="actions">' +
    button(state.resolutionStack.length ? 'Done · Return' : 'Done · Continue', 'done', 'primary') +
    '</div>';
  h +=
    '<details class="exploration-rules"><summary>Rules reminders</summary>' +
    markerLimitNote(card.roomMarkers.map((x) => x + ' marker').join()) +
    '<p>Align the diagram with the map. Do not place corridors outside the facility or leading into an existing room. Place corridor door slots toward the new room.</p><p><strong>If a corridor already has a Noise marker, leave it as it is. Do not add another marker and do not draw an Intruder token for this placement.</strong></p><p>A room holds at most 3 Secure tokens. You cannot Secure a room containing an Intruder.</p><p>Skip entrance effects only when explicitly instructed. Close only doors touching this room.</p>' +
    ruleReminders(r) +
    '</details>';
  return h;
}

export function movementGlyph(kind: string, orientation = 'horizontal') {
  const angle = orientation === 'northeast–southwest' ? -45 : orientation === 'northwest–southeast' ? 45 : 0;
  const label = kind === 'room' ? 'Room' : orientation + ' corridor';
  const path =
    kind === 'room'
      ? '<path d="M32 7 L54 19.5 V44.5 L32 57 L10 44.5 V19.5 Z"/>'
      : '<g transform="translate(32 32) rotate(' +
        angle +
        ')"><path d="M-25 -8 H-9 L-5 -13 H5 L9 -8 H25 V8 H9 L5 13 H-5 L-9 8 H-25 Z"/></g>';
  return (
    '<svg class="movement-glyph" viewBox="0 0 64 64" role="img" aria-label="' +
    escapeHtml(label) +
    '" xmlns="http://www.w3.org/2000/svg"><title>' +
    escapeHtml(label) +
    '</title><g fill="#1c3038" stroke="#e3e9dc" stroke-width="2.5" stroke-linejoin="round">' +
    path +
    '</g></svg>'
  );
}

export function eventEffectActions(text: string) {
  let h = '';
  if (/Noise roll/i.test(text)) h += button('Resolve noise · Roll die', 'noise', 'primary');
  if (/resolve.*Noise marker/i.test(text)) h += button('Resolve noise token', 'token:Noise marker', 'primary');
  if (text.includes('Hazard')) h += button('Resolve Hazard for a Character', 'hazard', 'primary');
  return h ? '<div class="actions">' + h + '</div>' : '';
}

export function eventReveal(r: Result, state: GameState) {
  const card = CATALOG.event.find((c) => c.id === r.cardId || c.title === r.title);
  if (!card) return '';
  const moves = !card.noMovement,
    rooms = card.roomMovement;
  const orientations = card.movementDirections;
  let h =
    '<div class="micro">Incoming event · resolve in order</div><h1>' +
    escapeHtml(card.title) +
    '</h1><div class="event-layout"><div class="event-moves">';
  if (moves) {
    h += targetingReminder();
    h +=
      '<div class="event-movement"><section class="movement-step"><div class="movement-step-heading"><span class="step-number">1</span><h2>Corridor movement</h2></div><div class="movement-route">' +
      orientations.map((o) => movementGlyph('corridor', o)).join('') +
      '<span class="move-arrow" aria-label="moves into">→</span>' +
      movementGlyph('room') +
      '</div><p>Move Intruders in these corridors toward their target. Go row by row from the top-left of the map.</p><p class="movement-critical"><strong>Into an occupied room: only the largest Intruder from each corridor enters and attempts 1 attack.</strong></p><div class="actions">' +
      button('Resolve attack', 'attack') +
      '</div></section>';
    if (rooms)
      h +=
        '<section class="movement-step"><div class="movement-step-heading"><span class="step-number">2</span><h2>Room movement</h2></div><div class="movement-route">' +
        movementGlyph('room') +
        '<span class="move-arrow" aria-label="moves into">→</span>' +
        '<span class="room-destinations">' +
        ['northwest–southeast', 'horizontal', 'northeast–southwest'].map((o) => movementGlyph('corridor', o)).join('') +
        '</span></div><p>Then move Intruders from rooms into the next corridor toward their target. A corridor holds 6 (the Queen counts as 4); larger Intruders go first.</p><p class="movement-critical"><strong>Intruders in a room with a Character stay there. They do not move out of combat.</strong></p></section>';
    h += '</div>';
  } else h += '<div class="no-movement">No Intruders move.</div>';
  h +=
    '</div><div class="event-effects"><section class="event-effect"><div class="micro">Main effect</div><p class="event-effect-copy">' +
    escapeHtml(card.main) +
    '</p>' +
    eventEffectActions(card.main) +
    markerLimitNote(card.main);
  if (/Activate the Autodestruction/.test(card.main))
    h +=
      '<div class="actions">' +
      (state.autodestruction === null
        ? button('Activate Autodestruction', 'autodestruct:on')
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
    '</section><section class="event-effect"><div class="micro">Secondary effect</div><p class="event-effect-copy">' +
    escapeHtml(card.secondary) +
    '</p>' +
    eventEffectActions(card.secondary);
  if (r.reshuffled) h += '<p class="note">Event deck reshuffled, including this card.</p>';
  h +=
    '</section><div class="actions">' +
    button(state.resolutionStack.length ? 'Done · Return' : 'Event complete · Continue', 'done', 'primary') +
    '</div></div></div><details class="exploration-rules"><summary>Movement and placement reminders</summary>' +
    ruleReminders(r) +
    '</details>';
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
    '<div class="micro">End of round · Bag development</div><h1>Bag development</h1><div class="bag-drawn"><span>Token drawn</span><strong>' +
    escapeHtml(type) +
    '</strong></div>';
  if (r.pending) {
    h +=
      '<section class="bag-outcome"><div class="bag-outcome-label">Queen token</div><h2>Is the Queen on the map?</h2><ul class="bag-results"><li>If she is on the map, activate her.</li><li>If she is not on the map, add <strong>2 Larva tokens</strong> to the bag.</li></ul><p class="note">The drawn Queen token has been returned to its reserve pile.</p><div class="actions">' +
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
      '<section class="bag-outcome"><div class="bag-outcome-label">' +
      (boardAction ? 'Resolve on the board' : 'What happened') +
      '</div><ul class="bag-results">' +
      points.map((x) => '<li>' + format(x) + '</li>').join('') +
      '</ul></section>';
    if (boardAction)
      h += targetingReminder() + '<div class="actions">' + button('Resolve attack, if needed', 'attack') + '</div>';
  }
  h += '<div class="bag-status"><strong>' + state.bag.length + '</strong> tokens in the bag</div>';
  if (!r.pending)
    h +=
      '<div class="actions">' +
      button(state.phase === null ? 'Done · Return' : 'Done · Return to round', 'done', 'primary') +
      '</div>';
  return h;
}

export function queenHealthReveal(r: Result, state: GameState) {
  const card = CATALOG.queen.find((c) => c.id === r.cardId);
  if (!card) return '<p>' + escapeHtml(r.text) + '</p>' + button('Done', 'done');
  const count = r.additionalDiscarded ?? card.extra,
    dead = state.decks.queen.length === 0;
  let h =
    '<h1 class="noise-token-title">Queen health</h1><section class="noise-token-effect"><p class="placement">' +
    escapeHtml(card.effect === 'tokens' ? 'All available Queen tokens added to the bag.' : card.text) +
    '</p></section><p class="note">' +
    count +
    ' additional queen health card' +
    (count === 1 ? '' : 's') +
    ' discarded</p>';
  if (dead)
    h +=
      '<div class="attack-branch lethal"><h2 class="attack-condition">The Queen is dead</h2><p class="attack-effect-line">Resolve this card’s effect, then remove her model and use the Queen-dead Intruder rules.</p></div>';
  h += '<div class="secure-box"><strong>Reset the Queen’s Hits track to 0.</strong></div>';
  let reminder = '',
    actions = '';
  if (card.effect === 'activate') h += targetingReminder();
  if (card.effect === 'repel') {
    reminder =
      '<ol><li>Move the Queen away from the Character who drew this card.</li><li>From the same room: that Character chooses the corridor she moves into. From an adjacent corridor: move her away from that Character.</li><li>If farther away, move her to the room or corridor with the lowest ID number.</li></ol><p>A closed Door is destroyed instead of moving through it. She cannot be repelled beyond the visible map; she stays where she is.</p><p>If she enters a room with Characters, she attempts an attack against the Character first in turn order there. Secure tokens may prevent this incoming attack.</p>';
    if (!dead) actions = button('Resolve attack for Queen, if needed', 'typedhazard:Queen');
  } else if (card.effect === 'activate') {
    reminder =
      '<p>If a Character is in her room, the Queen attacks. Otherwise, move her once toward the closest Character. If she enters a room with Characters, resolve her incoming attack.</p><p>Break targeting ties in favor of the Character triggering the effect, then turn order. Secure tokens prevent incoming attacks, not attacks by a Queen already in the room.</p>';
    if (!dead) actions = button('Resolve attack for Queen, if needed', 'typedhazard:Queen');
  } else if (card.effect === 'pool')
    reminder = '<p>Return the Queen model to the Intruder pool. Do not place her in a corridor or another room.</p>';
  else if (card.effect === 'noise') {
    reminder =
      '<p>Each Character in the Queen’s room makes a separate Noise roll. Resolve each roll fully before proceeding to the next Character.</p>';
    actions = button('Roll noise for a Character', 'noise', 'primary');
  } else if (card.effect === 'draw')
    reminder = '<p>Each Character in the Queen’s room draws 2 cards from their own Action deck.</p>';
  else if (card.effect === 'malfunction')
    reminder = '<p>Place the Malfunction marker in the room occupied by the Queen.</p>';
  if (reminder)
    h +=
      '<section class="queen-rule"><h2>' +
      ({
        repel: 'Repel rules reminder',
        activate: 'Queen activation rules reminder',
        pool: 'Return to pool',
        noise: 'Noise roll reminder',
        draw: 'Action cards',
        malfunction: 'Malfunction marker',
      }[card.effect] || 'Rules reminder') +
      '</h2>' +
      reminder +
      '</section>';
  h += '<div class="actions">' + actions + button('Done · Return', 'done', 'primary') + '</div>';
  return h;
}
