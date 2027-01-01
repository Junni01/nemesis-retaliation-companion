import type { ExplorationCard } from '../game/types';
import { CATALOG } from '../data/catalog';
import { escapeHtml } from './html';
import { TURN_LEFT, TURN_RIGHT } from './pictures';
import { art, cosine, hexagon, pathHTML, Pixels, sine } from './pixels';

// Display-only orientation preferences never change cards, corridors or game state.
let diagramAngle = 0;
// The same angle without wrapping at 360, so the map always turns the short way.
let shownAngle = 0;
// The map turns in jumps of whole blocks: this is the angle drawn right now.
let drawnAngle = 0;
let turnTimer: number | undefined;
let gyroEnabled = false;
let gyroHeading: number | null = null;
let gyroNorth: number | null = null;
let gyroTimer: number | undefined;
let rotationMessage = '';
let gyroRequest = 0;
export let gyroWanted = false;

try {
  const angle = Number(localStorage.getItem('retaliation-diagram-angle'));
  if (Number.isFinite(angle)) drawnAngle = shownAngle = diagramAngle = ((angle % 360) + 360) % 360;
} catch {}

try {
  const preferences = JSON.parse(localStorage.getItem('retaliation-diagram-gyro') || 'null');
  if (preferences) {
    gyroWanted = preferences.enabled === true;
    if (Number.isFinite(preferences.north)) gyroNorth = preferences.north;
  }
} catch {}

export function saveGyroPreferences() {
  try {
    localStorage.setItem('retaliation-diagram-gyro', JSON.stringify({ enabled: gyroWanted, north: gyroNorth }));
  } catch {}
}

export function resumeDiagramGyro() {
  if (!gyroWanted || !globalThis.DeviceOrientationEvent) return;
  gyroEnabled = true;
  gyroHeading = null;
  rotationMessage =
    gyroNorth === null
      ? 'Point the phone toward map North, then tap Set map North.'
      : 'Resuming gyro with saved map North…';
  globalThis.addEventListener?.('deviceorientation', onDiagramOrientation);
  clearTimeout(gyroTimer);
  gyroTimer = setTimeout(() => {
    if (gyroWanted && gyroHeading === null) {
      gyroEnabled = false;
      globalThis.removeEventListener?.('deviceorientation', onDiagramOrientation);
      rotationMessage = 'Map North is saved. Tap Gyro to reconnect the phone sensor.';
      syncDiagramRotation();
    }
  }, 6000);
  syncDiagramRotation();
}

export function wrapAngle(angle: number) {
  return ((angle % 360) + 360) % 360;
}

export function headingFromEvent(event: any, screenAngle = 0) {
  if (Number.isFinite(event.webkitCompassHeading) && event.webkitCompassHeading >= 0)
    return wrapAngle(event.webkitCompassHeading + screenAngle);
  if (Number.isFinite(event.alpha)) return wrapAngle(360 - event.alpha + screenAngle);
  return null;
}

export function saveDiagramAngle() {
  try {
    localStorage.setItem('retaliation-diagram-angle', String(diagramAngle));
  } catch {}
}

const gyroLabel = () =>
  gyroEnabled ? 'Lock rotation' : gyroWanted ? 'Resume gyro' : 'Follow the device with the gyro';

/** Buttons in the empty corners around the round map. */
function cornerControls() {
  const corner = (action: string, label: string, text: string, attributes = '') =>
    '<button type="button" class="map-corner" data-rotate="' +
    action +
    '" aria-label="' +
    label +
    '"' +
    attributes +
    '>' +
    text +
    '</button>';
  return (
    corner('reset', 'Reset map rotation', 'Reset') +
    corner('gyro', gyroLabel(), 'Gyro', ' aria-pressed="' + gyroEnabled + '"') +
    corner('left', 'Rotate map left 90 degrees', TURN_LEFT + ' 90°') +
    corner('right', 'Rotate map right 90 degrees', TURN_RIGHT + ' 90°')
  );
}

function rotationStatus() {
  return (
    '<figcaption class="diagram-controls"><button type="button" data-rotate="north" ' +
    (!gyroEnabled || gyroHeading === null ? 'hidden' : '') +
    '>Set map North</button><p class="note" data-rotation-status role="status">' +
    escapeHtml(rotationMessage) +
    '</p></figcaption>'
  );
}

/** Draws the map again in its new direction. The sensor already moves in small steps; a button turn takes a few. */
function turnMap() {
  clearTimeout(turnTimer);
  const maps = document.querySelectorAll?.<SVGElement>('[data-explore-map]');
  if (!maps?.length) {
    drawnAngle = shownAngle;
    return;
  }
  const left = shownAngle - drawnAngle,
    jump = gyroEnabled || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 360 : 15;
  if (Math.abs(left) < 1) return;
  drawnAngle += Math.max(-jump, Math.min(jump, left));
  maps.forEach((map) => {
    const card = CATALOG.explore.find((c) => c.id === map.dataset.exploreMap);
    if (card) map.innerHTML = mapPicture(card, Math.round(wrapAngle(drawnAngle)));
  });
  if (Math.abs(shownAngle - drawnAngle) >= 1) turnTimer = setTimeout(turnMap, 45);
}

export function syncDiagramRotation() {
  shownAngle += ((((diagramAngle - shownAngle) % 360) + 540) % 360) - 180;
  turnMap();
  document.querySelectorAll?.('[data-rotate="gyro"]').forEach((node) => {
    node.setAttribute('aria-label', gyroLabel());
    node.setAttribute('aria-pressed', String(gyroEnabled));
  });
  document
    .querySelectorAll?.('[data-rotate="north"]')
    .forEach((node) => ((node as HTMLElement).hidden = !gyroEnabled || gyroHeading === null));
  document.querySelectorAll?.('[data-rotation-status]').forEach((node) => (node.textContent = rotationMessage));
}

export function lockDiagram(message = 'Rotation locked.') {
  gyroRequest++;
  gyroEnabled = false;
  gyroWanted = false;
  gyroHeading = null;
  clearTimeout(gyroTimer);
  globalThis.removeEventListener?.('deviceorientation', onDiagramOrientation);
  rotationMessage = message;
  saveDiagramAngle();
  saveGyroPreferences();
  syncDiagramRotation();
}

export function rotateDiagram(delta: number) {
  lockDiagram('');
  diagramAngle = wrapAngle(diagramAngle + delta);
  saveDiagramAngle();
  syncDiagramRotation();
}

export function onDiagramOrientation(event: any) {
  if (!gyroEnabled) return;
  const heading = headingFromEvent(event, globalThis.screen?.orientation?.angle || globalThis.orientation || 0);
  if (heading === null) return;
  clearTimeout(gyroTimer);
  gyroHeading = heading;
  if (gyroNorth !== null) rotationMessage = 'Following phone rotation. Map North is saved.';
  if (gyroNorth !== null) {
    const target = wrapAngle(gyroNorth - heading);
    const delta = ((target - diagramAngle + 540) % 360) - 180;
    // Smooth sensor jitter and take the short path across North.
    diagramAngle = wrapAngle(diagramAngle + delta * 0.25);
  }
  syncDiagramRotation();
}

export async function enableDiagramGyro() {
  const request = ++gyroRequest;
  // Only iOS asks for permission, through a method the standard types leave out.
  const Orientation = globalThis.DeviceOrientationEvent as
    (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> }) | undefined;
  if (!Orientation) {
    rotationMessage = 'Phone rotation is unavailable here. Use the arrow buttons.';
    syncDiagramRotation();
    return;
  }
  try {
    if (typeof Orientation.requestPermission === 'function') {
      const permission = await Orientation.requestPermission();
      if (request !== gyroRequest) return;
      if (permission !== 'granted') {
        rotationMessage = 'Motion permission was not granted. Use the arrow buttons.';
        syncDiagramRotation();
        return;
      }
    }
    if (request !== gyroRequest) return;
    gyroWanted = true;
    saveGyroPreferences();
    resumeDiagramGyro();
  } catch {
    rotationMessage = 'Phone rotation could not be enabled. Use the arrow buttons.';
  }
  syncDiagramRotation();
}

export function calibrateDiagramNorth() {
  if (!gyroEnabled || gyroHeading === null) return;
  gyroNorth = gyroHeading;
  diagramAngle = 0;
  rotationMessage = 'Following phone rotation. Map North is saved.';
  saveGyroPreferences();
  saveDiagramAngle();
  syncDiagramRotation();
}

document.addEventListener('click', (e) => {
  const control = (e.target as HTMLElement).closest<HTMLElement>('[data-rotate]');
  if (!control) return;
  const action = control.dataset.rotate;
  if (action === 'left') rotateDiagram(-90);
  else if (action === 'right') rotateDiagram(90);
  else if (action === 'reset') {
    lockDiagram('');
    diagramAngle = 0;
    saveDiagramAngle();
    syncDiagramRotation();
  } else if (action === 'north') calibrateDiagramNorth();
  else if (action === 'gyro') {
    if (gyroEnabled) lockDiagram();
    else enableDiagramGyro();
  }
});

globalThis.addEventListener?.('pagehide', () => {
  saveDiagramAngle();
  saveGyroPreferences();
  clearTimeout(gyroTimer);
  globalThis.removeEventListener?.('deviceorientation', onDiagramOrientation);
});

globalThis.addEventListener?.('pageshow', () => {
  if (gyroWanted) resumeDiagramGyro();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    saveDiagramAngle();
    saveGyroPreferences();
    clearTimeout(gyroTimer);
    globalThis.removeEventListener?.('deviceorientation', onDiagramOrientation);
  } else if (gyroWanted) resumeDiagramGyro();
});

const DIRECTIONS = { E: 0, SE: 60, SW: 120, W: 180, NW: 240, NE: 300 };
// Everything on the map is measured in blocks from the middle of the new room.
const ROOM = 28;
const WALL = 24;
const CORRIDOR_END = 49;
const RING = 58;

const MARKERS = Object.fromEntries(
  Object.entries({
    // A warning triangle with sound spreading from a point.
    Noise:
      '......#...... .....###..... .....###..... ....#####.... ....#####.... ...#######... ...#.###.#... ..#.##.##.#.. ..#.#...#.#.. .##.##.##.##. .###.###.###. ############# #############',
    Fire: '......#...... ......##..... .....###..... ..#..####.... ..##.#####... .###.######.. .##########.. ############. #####.######. ####...#####. ####...#####. .###...####.. ..########...',
    Malfunction:
      '.....###..... .##..###..##. .###########. ..#########.. ..###...###.. ####.....#### ####.....#### ####.....#### ..###...###.. ..#########.. .###########. .##..###..##. .....###.....',
  }).map(([name, rows]) => {
    const picture = art(rows, -6, -6);
    // A dark edge keeps the marker clear of the floor behind it.
    return [name, pathHTML(picture.grown(), 'marker-edge') + pathHTML(picture, 'marker-face')];
  }),
);

/** Labels and markers stay upright: only their place turns with the map. */
const placed = ([x, y]: readonly [number, number], content: string, attributes = '') =>
  '<g transform="translate(' + Math.round(x) + ' ' + Math.round(y) + ')"' + attributes + '>' + content + '</g>';

const marker = (type: string, at: readonly [number, number]) =>
  placed(at, '<g class="map-marker">' + MARKERS[type] + '</g>', ' data-marker="' + type + '"');

function corridor(direction: string, angle: number) {
  const point = (along: number, across: number) =>
      [along * cosine(angle) - across * sine(angle), along * sine(angle) + across * cosine(angle)] as const,
    floor = [point(WALL, -8), point(CORRIDOR_END, -8), point(CORRIDOR_END, 8), point(WALL, 8)],
    plates = new Pixels(),
    walls = new Pixels();
  for (const along of [31, 37, 43]) plates.line(point(along, -7), point(along, 7));
  for (const side of [-8, -9, 8, 9]) walls.line(point(WALL, side), point(CORRIDOR_END, side));
  const [x, y] = point(-20, 0);
  return (
    '<g data-corridor="' +
    direction +
    '" class="map-corridor" style="--x:' +
    Math.round(x) +
    'px;--y:' +
    Math.round(y) +
    'px">' +
    pathHTML(new Pixels().fill(floor), 'map-floor') +
    pathHTML(plates, 'map-plates') +
    pathHTML(walls, 'map-walls') +
    '</g>'
  );
}

function legend(card: ExplorationCard) {
  const item = (picture: string, text: string) =>
    '<li><svg viewBox="-7 -7 15 15" aria-hidden="true">' + picture + '</svg><span>' + text + '</span></li>';
  const count = (text: string, n: number) => text + ' <b>×' + n + '</b>';
  return (
    '<ul class="map-legend" aria-label="On this map">' +
    item(
      '<path class="map-floor" d="M-6 -3H7V4H-6Z"/><path class="map-walls" d="M-6 -5H7V-3H-6ZM-6 4H7V6H-6Z"/>',
      count('Corridor', card.corridors.length),
    ) +
    (card.noiseMarkers.length ? item(MARKERS.Noise, count('Noise', card.noiseMarkers.length)) : '') +
    card.roomMarkers.map((type) => item(MARKERS[type], escapeHtml(type))).join('') +
    '</ul>'
  );
}

/** The map, turned to this angle. */
function mapPicture(card: ExplorationCard, turn: number) {
  const angleOf = (d: string) => DIRECTIONS[d as keyof typeof DIRECTIONS] + turn,
    at = (angle: number, r: number) => [r * cosine(angle), r * sine(angle)] as const,
    unknown = new Pixels(),
    linked = new Pixels(),
    ticks = new Pixels().ring(0, 0, RING);
  for (const d of Object.keys(DIRECTIONS)) {
    const open = card.corridors.some((c) => c === d);
    (open ? linked : unknown).outline(hexagon(ROOM, ...at(angleOf(d), WALL + CORRIDOR_END), turn), open ? 0 : 2);
  }
  for (const picture of [unknown, linked]) picture.keep((x, y) => Math.hypot(x, y) < RING - 4);
  for (let a = 0; a < 360; a += 10) ticks.line(at(a + turn, RING - (a % 30 ? 1 : 3)), at(a + turn, RING));
  const room = hexagon(ROOM, 0, 0, turn),
    type = card.roomType === 'ABC' ? 'A/B/C' : '?';
  return (
    pathHTML(unknown, 'map-neighbour') +
    pathHTML(linked, 'map-neighbour linked') +
    pathHTML(ticks, 'map-ticks') +
    card.corridors.map((d) => corridor(d, angleOf(d))).join('') +
    pathHTML(new Pixels().fill(room), 'map-room-floor') +
    pathHTML(
      new Pixels()
        .outline(room)
        .outline(hexagon(ROOM - 1, 0, 0, turn))
        .outline(hexagon(ROOM - 4, 0, 0, turn), 1),
      'map-room',
    ) +
    '<g class="map-content"><text class="map-room-type' +
    (type === '?' ? ' unknown' : '') +
    '" y="' +
    (card.roomMarkers.length ? -8 : 0) +
    '">' +
    type +
    '</text>' +
    card.roomMarkers.map((m, i) => marker(m, [card.roomMarkers.length === 2 ? i * 17 - 8 : 0, 9])).join('') +
    '</g>' +
    card.noiseMarkers.map((d) => marker('Noise', at(angleOf(d), 38))).join('') +
    ['E', 'S', 'W', 'N']
      .map((letter, i) => placed(at(i * 90 + turn, 63), '<text class="map-compass">' + letter + '</text>'))
      .join('') +
    '<path class="map-sweep" d="M-66 -66H66V-63H-66Z"/>'
  );
}

export function explorationDiagram(card: ExplorationCard | undefined) {
  if (!card) return '';
  const desc =
    'Room and corridor layout. ' +
    card.corridors.join(', ') +
    ' corridors; Noise: ' +
    (card.noiseMarkers.join(', ') || 'none') +
    '; room markers: ' +
    (card.roomMarkers.join(', ') || 'none') +
    '.';
  return (
    '<figure class="exploration-vector"><div class="map-frame"><svg class="map" viewBox="-66 -66 132 132" role="img" aria-label="' +
    escapeHtml(desc) +
    '"><title>' +
    escapeHtml(card.title) +
    '</title><desc>' +
    escapeHtml(desc) +
    '</desc><g data-explore-map="' +
    card.id +
    '">' +
    mapPicture(card, Math.round(wrapAngle(drawnAngle))) +
    '</g></svg>' +
    cornerControls() +
    '</div>' +
    legend(card) +
    rotationStatus() +
    '</figure>'
  );
}
