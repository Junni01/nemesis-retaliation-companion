/**
 * The screen of the motion tracker: half a circle in front of you, with you at the bottom.
 * Everything is drawn around the middle of its base, in a picture of 240 by 164.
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
export const arc = (distance: number, from = 180, to = 0) =>
  'M' + point(distance, from).join(' ') + 'A' + distance + ' ' + distance + ' 0 0 1 ' + point(distance, to).join(' ');
const path = (name: string, d: string) => '<path class="' + name + '" d="' + d + '"/>';

/** A second line beside an arc, closed off at both ends. */
const rail = (distance: number, from: number, to: number) =>
  arc(distance, from, to) + line(from, distance - 11, distance + 4) + line(to, distance - 11, distance + 4);

const [x, y] = BASE;
const SCALE = [
  arc(EDGE),
  arc(EDGE - 7, 180, 152),
  arc(EDGE - 7, 28, 0),
  ...[152, 132, 110, 90, 70, 48, 28].map((degrees) => line(degrees, EDGE - 9, EDGE + 4)),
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
  '<path class="radar-sweep" fill="url(#wave-' +
  id +
  ')" d="' +
  arc(EDGE) +
  'Z"/>' +
  path('radar-grid', SCALE) +
  path('radar-ping', arc(EDGE));

/** A contact is a soft blot of light. Those that are close together melt into one. */
export const bloom = (id: string, [cx, cy]: readonly number[], r: number) =>
  '<circle class="bloom" fill="url(#bloom-' + id + ')" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';

/** The solid lower part of the screen, with a gap for your own room. */
export const PANEL = path(
  'radar-panel',
  'M4 ' + y + 'H82l8 10v14q0 6 6 6h48q6 0 6-6v-14l8-10H236v30q0 6-6 6H10q-6 0-6-6Z',
);
