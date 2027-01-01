/**
 * The screen of the motion tracker: circles around you, with more room ahead than behind.
 * In a picture of 240 by 164, whatever is behind you runs off the lower edge.
 */
export const BASE = [120, 124] as const;
const EDGE = 112;
const INNER = 58;

/** A point at this distance, with 0 degrees to the right and 90 ahead. */
export function point(distance: number, degrees: number) {
  const angle = (degrees * Math.PI) / 180;
  return [BASE[0] + distance * Math.cos(angle), BASE[1] - distance * Math.sin(angle)].map((n) => Number(n.toFixed(1)));
}
const line = (degrees: number, from: number, to: number) =>
  'M' + point(from, degrees).join(' ') + 'L' + point(to, degrees).join(' ');
export const arc = (distance: number, from = 235, to = -55) =>
  'M' +
  point(distance, from).join(' ') +
  'A' +
  distance +
  ' ' +
  distance +
  ' 0 ' +
  (from - to > 180 ? 1 : 0) +
  ' 1 ' +
  point(distance, to).join(' ');
const circle = (name: string) =>
  '<circle class="' + name + '" cx="' + BASE[0] + '" cy="' + BASE[1] + '" r="' + EDGE + '"/>';

/** A second line beside an arc, closed off at both ends. */
const rail = (distance: number, from: number, to: number) =>
  arc(distance, from, to) + line(from, distance - 11, distance + 4) + line(to, distance - 11, distance + 4);

const [x, y] = BASE;
const SCALE = [
  arc(EDGE),
  arc(EDGE - 7, 235, 152),
  arc(EDGE - 7, 28, -55),
  ...[180, 152, 132, 110, 90, 70, 48, 28, 0].map((degrees) => line(degrees, EDGE - 9, EDGE + 4)),
  arc(INNER),
  rail(INNER + 7, 158, 112),
  rail(INNER + 7, 68, 22),
  ...[135, 45].map((degrees) => line(degrees, INNER, EDGE)),
  line(90, 42, EDGE),
  // The small marker straight ahead.
  'M' + x + ' ' + (y - 45) + 'l5 3-5 3-5-3Z',
].join('');

/** `id` keeps the colours of one picture apart from those of another. */
export const trackerHTML = (id: string) =>
  '<defs><radialGradient id="wave-' +
  id +
  '" gradientUnits="userSpaceOnUse" cx="' +
  x +
  '" cy="' +
  y +
  '" r="' +
  EDGE +
  '"><stop class="wave-tail" offset=".5"/><stop class="wave-glow" offset=".86"/><stop class="wave-front" offset="1"/></radialGradient>' +
  '<radialGradient id="bloom-' +
  id +
  '"><stop class="bloom-core" offset=".5"/><stop class="bloom-glow" offset=".68"/><stop class="wave-tail" offset="1"/></radialGradient></defs>' +
  circle('radar-sweep" fill="url(#wave-' + id + ')') +
  '<path class="radar-grid" d="' +
  SCALE +
  '"/>' +
  circle('radar-ping');

/** A contact is a soft blot of light. Those that are close together melt into one. */
export const bloom = (id: string, [cx, cy]: readonly number[], r: number) =>
  '<circle class="bloom" fill="url(#bloom-' + id + ')" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
