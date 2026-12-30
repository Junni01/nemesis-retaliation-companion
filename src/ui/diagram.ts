import type { ExplorationCard } from '../game/types';
import { escapeHtml } from './html';

// Display-only orientation preferences never change cards, corridors or game state.
let diagramAngle = 0;
let gyroEnabled = false;
let gyroHeading: number | null = null;
let gyroNorth: number | null = null;
let gyroTimer: number | undefined;
let rotationMessage = '';
let gyroRequest = 0;
export let gyroWanted = false;

try {
  const angle = Number(localStorage.getItem('retaliation-diagram-angle'));
  if (Number.isFinite(angle)) diagramAngle = ((angle % 360) + 360) % 360;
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
      rotationMessage = 'Map North is saved. Tap Resume gyro to reconnect the phone sensor.';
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

export function rotationControls() {
  return (
    '<figcaption class="diagram-controls"><div class="diagram-buttons"><button type="button" data-rotate="left" aria-label="Rotate diagram left 90 degrees">↶ 90°</button><button type="button" data-rotate="right" aria-label="Rotate diagram right 90 degrees">↷ 90°</button><button type="button" data-rotate="reset">Reset</button><button type="button" data-rotate="gyro">' +
    (gyroEnabled ? 'Lock rotation' : gyroWanted ? 'Resume gyro' : 'Enable gyro') +
    '</button><button type="button" data-rotate="north" ' +
    (!gyroEnabled || gyroHeading === null ? 'hidden' : '') +
    '>Set map North</button></div><p class="note" data-rotation-status role="status">' +
    escapeHtml(rotationMessage || 'Static diagram. Use the arrows to match the map.') +
    '</p></figcaption>'
  );
}

export function syncDiagramRotation() {
  document
    .querySelectorAll?.('[data-explore-rotation]')
    .forEach((node) => node.setAttribute('transform', 'rotate(' + diagramAngle + ' 210 178)'));
  document
    .querySelectorAll?.('[data-rotate="gyro"]')
    .forEach((node) => (node.textContent = gyroEnabled ? 'Lock rotation' : gyroWanted ? 'Resume gyro' : 'Enable gyro'));
  document
    .querySelectorAll?.('[data-rotate="north"]')
    .forEach((node) => ((node as HTMLElement).hidden = !gyroEnabled || gyroHeading === null));
  document
    .querySelectorAll?.('[data-rotation-status]')
    .forEach((node) => (node.textContent = rotationMessage || 'Static diagram. Use the arrows to match the map.'));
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
  lockDiagram('Static diagram.');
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
    lockDiagram('Static diagram.');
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

export function explorationDiagram(card: ExplorationCard | undefined) {
  if (!card) return '';
  const directions = {
    E: [1, 0, 0],
    SE: [0.5, 0.8660254, 60],
    SW: [-0.5, 0.8660254, 120],
    W: [-1, 0, 180],
    NW: [-0.5, -0.8660254, 240],
    NE: [0.5, -0.8660254, 300],
  };
  const symbol = (type: string, x: number, y: number) => {
    let shape =
      type === 'Noise'
        ? '<path d="M0 -15 L17 14 H-17 Z" fill="#eeb452"/><path d="M-5 -3 Q-11 3 -5 9 M5 -3 Q11 3 5 9" stroke="#18242a" stroke-width="2" fill="none"/><circle cy="4" r="2" fill="#18242a"/>'
        : type === 'Fire'
          ? '<path d="M1 -18 C9 -9 2 -6 9 -2 C15 -10 12 -14 15 -17 C21 8 11 18 0 18 C-15 18 -22 7 -12 -5 C-13 7 -4 4 1 -18Z" fill="#f08d42"/>'
          : '<g fill="#a9b8c0">' +
            Array.from(
              { length: 8 },
              (_, i) => '<rect x="-4" y="-20" width="8" height="12" transform="rotate(' + i * 45 + ')"/>',
            ).join('') +
            '<circle r="14"/><circle r="6" fill="#142127"/></g>';
    return '<g data-marker="' + type + '" transform="translate(' + x + ' ' + y + ')">' + shape + '</g>';
  };
  let corridors = card.corridors
    .map(
      (d) =>
        '<g data-corridor="' +
        d +
        '" transform="translate(210 178) rotate(' +
        directions[d][2] +
        ')"><path d="M72 -23 H153 V23 H72" fill="#23353e" stroke="#8ea3ab" stroke-width="2"/></g>',
    )
    .join('');
  let noise = card.noiseMarkers
    .map((d) => symbol('Noise', 210 + directions[d][0] * 126, 178 + directions[d][1] * 126))
    .join('');
  let markers = card.roomMarkers
    .map((type, i) => symbol(type, card.roomMarkers.length === 2 ? 185 + i * 52 : 210, 211))
    .join('');
  let desc =
    'Room and corridor layout. ' +
    card.corridors.join(', ') +
    ' corridors; Noise: ' +
    (card.noiseMarkers.join(', ') || 'none') +
    '; room markers: ' +
    (card.roomMarkers.join(', ') || 'none') +
    '.';
  return (
    '<figure class="exploration-vector"><svg viewBox="-10 -42 440 440" role="img" aria-label="' +
    escapeHtml(desc) +
    '" xmlns="http://www.w3.org/2000/svg"><title>' +
    escapeHtml(card.title) +
    '</title><desc>' +
    escapeHtml(desc) +
    '</desc><g data-explore-rotation transform="rotate(' +
    diagramAngle +
    ' 210 178)"><path d="M210 -8 V-32 M203 -23 L210 -32 L217 -23" fill="none" stroke="#a9b8c0" stroke-width="2"/><text x="210" y="8" fill="#a9b8c0" text-anchor="middle" font-size="12">N</text>' +
    corridors +
    '<path d="M210 93 L284 135.5 V220.5 L210 263 L136 220.5 V135.5 Z" fill="#142127" stroke="#dce5dd" stroke-width="2.5"/><circle cx="210" cy="137" r="7" fill="#e6ece5"/><path d="M197 159 Q197 146 210 146 Q223 146 223 159" fill="none" stroke="#e6ece5" stroke-width="5"/>' +
    noise +
    markers +
    '</g></svg>' +
    rotationControls() +
    '</figure>'
  );
}
