import type { Result } from '../game/types';
import { TOKENS } from '../data/tokens';
import { ICONS } from './html';

/** Intruders found by the radar: lurking in the corridor, or in the room itself. */
export interface Contacts {
  where: 'corridor' | 'room';
  count: number;
  /** How many of them are Drones, drawn larger. */
  drones: number;
  /** The Queen lights up the whole edge: the app cannot know where she is. */
  queen: boolean;
}
export interface Radar {
  /** A Noise marker, on its own tab. */
  marker?: boolean;
  /** A Hazard: the room itself is in danger. */
  alarm?: boolean;
  contacts?: Contacts;
  /** The roll is still secret, so the alarm waits for the answer. */
  secret?: boolean;
  /** Contacts wait to be found one by one. */
  scanning?: boolean;
}

const PIPS = [
  [137, 42],
  [98, 55],
  [165, 71],
  [64, 82],
];

/** What a drawn token puts on the radar. */
export function contactsFor(r: Result): Contacts {
  const type = TOKENS[r.tokenId!]?.type || r.title.replace(/ token.*/, ''),
    where = r.type === 'Hazard' ? 'room' : 'corridor';
  if (type === 'Blank') return { where, count: 0, drones: 0, queen: false };
  if (type === 'Queen') {
    const alive = !!(r.pending || r.queenInstruction || r.queenActivated !== undefined);
    return { where, count: 1, drones: alive ? 0 : 1, queen: alive };
  }
  if (where === 'room' || type === 'Larva') return { where, count: 1, drones: type === 'Drone' ? 1 : 0, queen: false };
  const [adults, drones = 0] = (r.back || TOKENS[r.tokenId!].back).split('+').map(Number);
  return { where, count: adults + drones, drones, queen: false };
}

/** The room is in the middle, with contacts around it. Directions on the board are not shown. */
export function radarHTML({ marker, alarm, contacts, secret, scanning }: Radar) {
  const hidden = secret ? ' radar-secret' : '',
    contact = 'blip' + (scanning ? '' : ' on');
  let pips = '';
  if (contacts?.queen) pips = '<circle class="' + contact + ' queen" data-contact cx="120" cy="120" r="112"/>';
  else if (contacts?.where === 'room' && contacts.count)
    pips =
      '<g class="' +
      contact +
      ' drop" data-contact><circle class="drop-ring" cx="120" cy="120" r="34"/><circle class="pip" cx="120" cy="120" r="11"/></g>';
  else if (contacts)
    pips = PIPS.slice(0, contacts.count)
      .map(([x, y], i) => {
        const drone = i >= contacts.count - contacts.drones;
        return (
          '<g class="' +
          contact +
          '" data-contact style="--i:' +
          i +
          '"><circle class="pip-glow" cx="' +
          x +
          '" cy="' +
          y +
          '" r="' +
          (drone ? 14 : 11) +
          '"/><circle class="pip" cx="' +
          x +
          '" cy="' +
          y +
          '" r="' +
          (drone ? 8 : 5.5) +
          '"/></g>'
        );
      })
      .join('');
  return (
    '<div class="radar' +
    (alarm && !secret ? ' alarm' : '') +
    '" style="--at:-' +
    (Date.now() % 12000) +
    'ms" aria-hidden="true"><i class="radar-sweep"></i><svg viewBox="0 0 240 240"><g class="radar-grid"><circle cx="120" cy="120" r="112"/><circle cx="120" cy="120" r="75"/><circle cx="120" cy="120" r="38"/><path d="M120 158v74M8 120h74M158 120h74M120 82V8' +
    '"/></g><circle class="radar-ping" cx="120" cy="120" r="112"/>' +
    (marker ? '<g class="radar-marker" transform="translate(103 34) scale(1.42)">' + ICONS.marker + '</g>' : '') +
    '<path class="radar-room" d="m120 97 20 11.500v23L120 143l-20-11.500v-23Z"/>' +
    (alarm ? '<path class="radar-alarm' + hidden + '" d="m120 97 20 11.500v23L120 143l-20-11.500v-23Z"/>' : '') +
    pips +
    '</svg></div>'
  );
}

/** The picture and what to do about it: stacked, or side by side on a wide screen. */
export function consoleHTML(picture: string, side: string) {
  return (
    '<div class="console"><div class="console-picture">' +
    picture +
    '</div><div class="console-side">' +
    side +
    '</div></div>'
  );
}
