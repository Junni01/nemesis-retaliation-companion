import type { Result } from '../game/types';
import { TOKENS } from '../data/tokens';
import { DITHER, hexagon, pathHTML, Pixels } from './pixels';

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

// The tracker is 120 × 120 blocks, with the room in the middle.
const SIZE = 120;
const MIDDLE = 59.5;
const EDGE = 56;
const PIPS = [
  [68, 21],
  [49, 27],
  [83, 35],
  [32, 41],
];

const ring = (r: number, width = 1) => new Pixels().ring(MIDDLE, MIDDLE, r, width);
const GRID = pathHTML(
  ring(EDGE)
    .ring(MIDDLE, MIDDLE, 38)
    .ring(MIDDLE, MIDDLE, 20)
    .line([MIDDLE, 3], [MIDDLE, 40], 1)
    .line([MIDDLE, 79], [MIDDLE, 116], 1)
    .line([3, MIDDLE], [40, MIDDLE], 1)
    .line([79, MIDDLE], [116, MIDDLE], 1),
  'radar-grid',
);
const room = hexagon(13, MIDDLE, MIDDLE);
const FLOOR = new Pixels().fill(room).outline(room);
const ROOM =
  pathHTML(FLOOR, 'radar-floor') +
  pathHTML(new Pixels().outline(room).outline(hexagon(12, MIDDLE, MIDDLE)), 'radar-room');

/** A wave that spreads in jumps: one ring after another lights up. */
export const wave = (rings: string[], name: string) =>
  '<g class="wave ' +
  name +
  '" style="--n:' +
  rings.length +
  '">' +
  rings.map((path, i) => path.replace('<path', '<path style="--i:' + i + '"')).join('') +
  '</g>';
const PING = wave(
  [18, 24, 30, 36, 42, 48, 54].map((r) => pathHTML(ring(r))),
  'radar-ping',
);
const LANDING = wave(
  [16, 20, 24, 28].map((r) => pathHTML(ring(r, 2))),
  'drop-ring',
);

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
export function radarHTML({ alarm, contacts, secret, scanning }: Radar) {
  const hidden = secret ? ' radar-secret' : '',
    contact = 'blip' + (scanning ? '' : ' on');
  let pips = '';
  if (contacts?.queen) pips = '<path class="' + contact + ' queen" data-contact d="' + ring(EDGE, 5).path() + '"/>';
  else if (contacts?.where === 'room' && contacts.count)
    pips =
      '<g class="' +
      contact +
      ' drop" data-contact>' +
      LANDING +
      pathHTML(new Pixels().disc(MIDDLE, MIDDLE, 5.5), 'pip') +
      '</g>';
  else if (contacts)
    pips = PIPS.slice(0, contacts.count)
      .map(([x, y], i) => {
        const r = i >= contacts.count - contacts.drones ? 4 : 2;
        return (
          '<g class="' +
          contact +
          '" data-contact style="--i:' +
          i +
          '">' +
          pathHTML(new Pixels().disc(x, y, r + 4, 0.4), 'pip-glow') +
          pathHTML(new Pixels().disc(x, y, r), 'pip') +
          '</g>'
        );
      })
      .join('');
  return (
    '<div class="radar' +
    (alarm && !secret ? ' alarm' : '') +
    '" style="--at:-' +
    (Date.now() % 12000) +
    'ms" aria-hidden="true"><canvas class="radar-sweep" width="' +
    SIZE +
    '" height="' +
    SIZE +
    '"></canvas><svg viewBox="0 0 120 120">' +
    GRID +
    PING +
    ROOM +
    (alarm ? pathHTML(FLOOR, 'radar-alarm' + hidden) : '') +
    pips +
    '</svg></div>'
  );
}

/** The blocks that the beam can light, with their direction and their place in the pattern. */
const beam: { at: number; angle: number; shade: number }[] = [];
for (let y = 0; y < SIZE; y++)
  for (let x = 0; x < SIZE; x++) {
    const dx = x - MIDDLE,
      dy = y - MIDDLE;
    if (Math.hypot(dx, dy) < EDGE)
      beam.push({
        at: (y * SIZE + x) * 4,
        angle: Math.atan2(dy, dx) / (2 * Math.PI) + 1,
        shade: DITHER[(y & 3) * 4 + (x & 3)] / 16,
      });
  }

/** The beam lights the blocks it passes, and they fade in patches behind it. */
function sweep() {
  document.querySelectorAll<HTMLCanvasElement>('.radar-sweep').forEach((canvas) => {
    const context = canvas.offsetWidth ? canvas.getContext('2d') : null;
    if (!context) return;
    const turn = canvas.closest('.stage') ? 1500 : 4000,
      now = (Date.now() % turn) / turn,
      image = context.createImageData(SIZE, SIZE);
    for (const { at, angle, shade } of beam) {
      const behind = (now - angle + 2) % 1,
        light = (1 - behind / 0.34) ** 1.5;
      if (behind > 0.34 || light <= shade) continue;
      const bright = behind < 0.012;
      image.data.set(bright ? [157, 255, 192, 255] : light > 0.7 ? [56, 185, 106, 255] : [31, 122, 66, 255], at);
    }
    context.putImageData(image, 0, 0);
  });
}

/** Stands still without effects, and rests while the page is hidden. */
export function startRadar(moving: () => boolean) {
  globalThis.setInterval?.(() => {
    if (!document.hidden && moving()) sweep();
  }, 80);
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
