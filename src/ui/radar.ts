import type { Result } from '../game/types';
import { TOKENS } from '../data/tokens';
import { arc, BASE, bloom, point, trackerHTML } from './tracker';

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
  /** A Hazard: the room itself is in danger. */
  alarm?: boolean;
  contacts?: Contacts;
  /** The roll is still secret, so the alarm waits for the answer. */
  secret?: boolean;
  /** Contacts wait to be found one by one. */
  scanning?: boolean;
}

/** Milliseconds between waves while there are contacts. Every radar keeps the same beat, so they never jump. */
const SWEEP = 1500;
/** How long the wave takes from the middle to the contacts: none in the room, and the edge for the Queen. */
const reach = ({ where, queen }: Contacts) => (queen ? 900 : where === 'room' ? 0 : 630);

/** An Intruder that comes into the room rushes in from the edge: when it flashes, and when it has arrived. */
export const RUSH = [0, 260, 480, 680, 860, 1000];
export const RUSH_TIME = RUSH.at(-1)!;

/** Milliseconds until a wave finds the contacts, but at least this long. Those that rush in are found at the edge. */
export function nextSweep(contacts: Contacts, earliest: number) {
  const found = contacts.where === 'room' ? 900 : reach(contacts),
    past = (Date.now() + earliest - found + SWEEP) % SWEEP;
  return earliest + ((SWEEP - past) % SWEEP);
}

/** Far enough apart to be counted. */
const PLACES = [point(82, 106), point(88, 62), point(84, 146), point(86, 28)];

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

const [x, y] = BASE;
const ROOM = 'm' + x + ' ' + (y - 21) + ' 18 10.500v21L' + x + ' ' + (y + 21) + 'l-18-10.500v-21Z';

/** The room is low in the picture, with contacts ahead of it. Directions on the board are not shown. */
export function radarHTML({ alarm, contacts, secret, scanning }: Radar) {
  const hidden = secret ? ' radar-secret' : '',
    contact = 'blip' + (scanning ? '' : ' on'),
    // The build-up and the screen behind it can both hold a radar.
    id = scanning || secret ? 'scan' : 'view';
  let blips = '';
  if (contacts?.queen)
    blips =
      '<g class="' +
      contact +
      ' queen" data-contact><path class="queen-glow" d="' +
      arc(104) +
      '"/><path d="' +
      arc(104) +
      '"/></g>';
  else if (contacts?.where === 'room' && contacts.count)
    blips =
      '<g class="' +
      contact +
      ' drop" data-contact><circle class="drop-ring" cx="' +
      x +
      '" cy="' +
      y +
      '" r="34"/>' +
      bloom(id, BASE, 24) +
      '</g>';
  else if (contacts)
    blips = PLACES.slice(0, contacts.count)
      .map(
        (place, i) =>
          '<g class="' +
          contact +
          '" data-contact style="--i:' +
          i +
          '">' +
          bloom(id, place, i >= contacts.count - contacts.drones ? 29 : 21) +
          '</g>',
      )
      .join('');
  return (
    '<div class="radar' +
    (alarm && !secret ? ' alarm' : '') +
    '" style="--at:-' +
    (Date.now() % 12000) +
    'ms' +
    (contacts ? ';--reach:' + (reach(contacts) - SWEEP) + 'ms' : '') +
    '" aria-hidden="true"><svg viewBox="0 0 240 164">' +
    trackerHTML(id) +
    '<path class="radar-room" d="' +
    ROOM +
    '"/>' +
    (alarm ? '<path class="radar-alarm' + hidden + '" d="' + ROOM + '"/>' : '') +
    blips +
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
