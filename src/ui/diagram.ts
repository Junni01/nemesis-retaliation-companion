import type { ExplorationCard } from '../game/types';
import { escapeHtml } from './html';

// Display-only orientation preferences never change cards, corridors or game state.
let diagramAngle = 0;
// The same angle without wrapping at 360, so the map always turns the short way.
let shownAngle = 0;
let gyroEnabled = false;
let gyroHeading: number | null = null;
let gyroNorth: number | null = null;
let gyroTimer: number | undefined;
let rotationMessage = '';
let gyroRequest = 0;
export let gyroWanted = false;

try {
  const angle = Number(localStorage.getItem('retaliation-diagram-angle'));
  if (Number.isFinite(angle)) shownAngle = diagramAngle = ((angle % 360) + 360) % 360;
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
    corner('left', 'Rotate map left 90 degrees', '↶ 90°') +
    corner('right', 'Rotate map right 90 degrees', '↷ 90°')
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

export function syncDiagramRotation() {
  shownAngle += ((((diagramAngle - shownAngle) % 360) + 540) % 360) - 180;
  document.querySelectorAll?.<SVGElement>('[data-explore-rotation]').forEach((node) => {
    // The sensor already moves in small steps; only button turns are animated.
    node.classList.toggle('live', gyroEnabled);
    node.style.setProperty('--turn', shownAngle + 'deg');
  });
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
// Everything on the map is measured from the middle of the new room.
const ROOM = 86;
const WALL = 74.5;
const CORRIDOR_END = 150;
const RING = 176;

const hexagon = (r: number, x = 0, y = 0) =>
  'M' +
  [30, 90, 150, 210, 270, 330]
    .map((a) => (x + r * cosine(a)).toFixed(1) + ' ' + (y + r * sine(a)).toFixed(1))
    .join('L') +
  'Z';
const cosine = (degrees: number) => Math.cos((degrees * Math.PI) / 180);
const sine = (degrees: number) => Math.sin((degrees * Math.PI) / 180);

const MARKERS: Record<string, string> = {
  Noise:
    '<path d="M0 -17 19 15H-19Z" fill="#eeb452" stroke="#eeb452" stroke-width="3" stroke-linejoin="round"/><path d="M-6 -2Q-12 4 -6 11M6 -2Q12 4 6 11" stroke="#18242a" stroke-width="2.5" fill="none"/><circle cy="5" r="2.6" fill="#18242a"/>',
  Fire: '<path d="M1 -18C9 -9 2 -6 9 -2 15 -10 12 -14 15 -17 21 8 11 18 0 18-15 18-22 7-12 -5-13 7-4 4 1 -18Z" fill="#f08d42"/><path d="M1 1C6 6 7 15 0 15-7 15-7 8 1 1Z" fill="#ffd9a0"/>',
  Malfunction:
    '<g fill="#b9c8cf">' +
    [0, 45, 90, 135, 180, 225, 270, 315]
      .map((a) => '<rect x="-4" y="-20" width="8" height="12" transform="rotate(' + a + ')"/>')
      .join('') +
    '<circle r="14"/><circle r="6" fill="#142127"/></g>',
};

/** Keeps labels and markers readable while the map around them turns. */
const upright = (x: number, y: number, content: string, attributes = '') =>
  '<g transform="translate(' +
  x.toFixed(1) +
  ' ' +
  y.toFixed(1) +
  ')"' +
  attributes +
  '><g class="map-upright">' +
  content +
  '</g></g>';

const marker = (type: string, x: number, y: number) =>
  upright(x, y, '<g class="map-marker">' + MARKERS[type] + '</g>', ' data-marker="' + type + '"');

function corridor(direction: string) {
  return (
    '<g data-corridor="' +
    direction +
    '" transform="rotate(' +
    DIRECTIONS[direction as keyof typeof DIRECTIONS] +
    ')"><g class="map-corridor"><path class="map-floor" d="M' +
    WALL +
    ' -25H' +
    CORRIDOR_END +
    'V25H' +
    WALL +
    'Z"/><path class="map-plates" d="M94 -25V25M113 -25V25M132 -25V25"/><path class="map-walls" d="M' +
    WALL +
    ' -25H' +
    CORRIDOR_END +
    'M' +
    WALL +
    ' 25H' +
    CORRIDOR_END +
    '"/></g></g>'
  );
}

function legend(card: ExplorationCard) {
  const item = (picture: string, text: string) =>
    '<li><svg viewBox="-22 -22 44 44" aria-hidden="true">' + picture + '</svg><span>' + text + '</span></li>';
  const count = (text: string, n: number) => text + ' <b>×' + n + '</b>';
  return (
    '<ul class="map-legend" aria-label="On this map">' +
    item(
      '<path class="map-floor" d="M-20 -11H20V11H-20Z"/><path class="map-walls" d="M-20 -11H20M-20 11H20"/>',
      count('Corridor', card.corridors.length),
    ) +
    (card.noiseMarkers.length ? item(MARKERS.Noise, count('Noise', card.noiseMarkers.length)) : '') +
    card.roomMarkers.map((type) => item(MARKERS[type], escapeHtml(type))).join('') +
    '</ul>'
  );
}

export function explorationDiagram(card: ExplorationCard | undefined) {
  if (!card) return '';
  const at = (d: string, r: number): [number, number] => {
    const angle = DIRECTIONS[d as keyof typeof DIRECTIONS];
    return [r * cosine(angle), r * sine(angle)];
  };
  const neighbours = Object.keys(DIRECTIONS)
    .map(
      (d) =>
        '<path class="map-neighbour' +
        (card.corridors.some((c) => c === d) ? ' linked' : '') +
        '" d="' +
        hexagon(ROOM, ...at(d, WALL + CORRIDOR_END)) +
        '"/>',
    )
    .join('');
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5)
    .map((a) => {
      const inner = RING - (a % 30 ? 4 : 9);
      return (
        'M' +
        (inner * cosine(a)).toFixed(1) +
        ' ' +
        (inner * sine(a)).toFixed(1) +
        'L' +
        (RING * cosine(a)).toFixed(1) +
        ' ' +
        (RING * sine(a)).toFixed(1)
      );
    })
    .join('');
  const compass = [
    ['N', 0, -188],
    ['E', 188, 0],
    ['S', 0, 188],
    ['W', -188, 0],
  ] as const;
  const type = card.roomType === 'ABC' ? 'A/B/C' : '?';
  const room =
    '<text class="map-room-type' +
    (type === '?' ? ' unknown' : '') +
    '" y="' +
    (card.roomMarkers.length ? -22 : 0) +
    '">' +
    type +
    '</text>' +
    card.roomMarkers
      .map(
        (m, i) =>
          '<g data-marker="' +
          m +
          '" transform="translate(' +
          (card.roomMarkers.length === 2 ? i * 52 - 26 : 0) +
          ' 28)"><g class="map-marker">' +
          MARKERS[m] +
          '</g></g>',
      )
      .join('');
  const desc =
    'Room and corridor layout. ' +
    card.corridors.join(', ') +
    ' corridors; Noise: ' +
    (card.noiseMarkers.join(', ') || 'none') +
    '; room markers: ' +
    (card.roomMarkers.join(', ') || 'none') +
    '.';
  return (
    '<figure class="exploration-vector"><div class="map-frame"><svg class="map' +
    (gyroEnabled ? ' live' : '') +
    '" data-explore-rotation style="--turn:' +
    shownAngle +
    'deg" viewBox="-198 -198 396 396" role="img" aria-label="' +
    escapeHtml(desc) +
    '" xmlns="http://www.w3.org/2000/svg"><title>' +
    escapeHtml(card.title) +
    '</title><desc>' +
    escapeHtml(desc) +
    '</desc><clipPath id="map-edge"><circle r="' +
    (RING - 10) +
    '"/></clipPath><circle class="map-ground" r="' +
    RING +
    '"/><g class="map-turn"><g clip-path="url(#map-edge)">' +
    neighbours +
    '</g><path class="map-ticks" d="' +
    ticks +
    '"/>' +
    card.corridors.map((d) => corridor(d)).join('') +
    '<path class="map-room" d="' +
    hexagon(ROOM) +
    '"/><path class="map-room-inner" d="' +
    hexagon(ROOM - 9) +
    '"/>' +
    '<g class="map-content">' +
    upright(0, 0, room) +
    '</g>' +
    card.noiseMarkers.map((d) => marker('Noise', ...at(d, 116))).join('') +
    compass
      .map(([letter, x, y]) =>
        upright(x, y, '<text class="map-compass' + (letter === 'N' ? ' north' : '') + '">' + letter + '</text>'),
      )
      .join('') +
    '</g><g class="map-sweep"><path d="M0 0 -88 -152.400A176 176 0 0 1 0 -176Z"/><path d="M0 0V-176"/></g></svg>' +
    cornerControls() +
    '</div>' +
    legend(card) +
    rotationStatus() +
    '</figure>'
  );
}
