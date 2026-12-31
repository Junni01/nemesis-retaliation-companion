import { EGG } from './nest';
import { timeLines, type Tone, type TypedLine } from './typing';

/**
 * The build-up to an Event card: a picture for its kind of trouble, a short report, then its name.
 * It only sets the mood. The app cannot see the board, so nothing here says which rooms are hit.
 */
export interface EventScene {
  picture: Picture;
  tone: Tone;
  lines: TypedLine[];
  /** Milliseconds until the name of the event appears. */
  titleAt: number;
}

type Picture =
  | 'fire'
  | 'blast'
  | 'failure'
  | 'heat'
  | 'overheat'
  | 'contacts'
  | 'hatching'
  | 'guarded'
  | 'crew'
  | 'queen'
  | 'flatline';
type Line = [text: string, tone: Tone];

const EVENTS: Record<string, [Picture, ...Line[]]> = {
  'Damaging Fire': ['fire', ['Fire spreading', 'warning'], ['Systems damaged', 'danger']],
  'Fire Breath': ['fire', ['Oxygen feeding the fire', 'danger']],
  'Short Circuit': ['fire', ['Short circuit', 'warning'], ['Ignition', 'danger']],
  'Landing Zone Explodes': ['blast', ['Blast at the Landing Zone', 'danger']],
  'System Failure': ['failure', ['Computers offline', 'danger']],
  Damage: ['failure', ['Damage near contacts', 'danger']],
  'Life Support Failure': ['failure', ['Oxygen supply offline', 'danger']],
  'Rise of the Machine': ['failure', ['Robot: not responding', 'danger']],
  'Generators Overheat': ['heat', ['Generator temperature rising', 'warning']],
  'Reactor Overheating': ['overheat', ['Reactor critical', 'danger'], ['Check cooling system', 'warning']],
  'Overwhelming Enemies': ['contacts', ['Multiple contacts', 'danger']],
  'No Way Out': ['contacts', ['Landing Zone surrounded', 'danger']],
  'Breaking In': ['contacts', ['Barricades breached', 'danger']],
  'Scent of Prey': ['contacts', ['They have your scent', 'danger']],
  Panic: ['contacts', ['Heart rate rising', 'warning']],
  Hatching: ['hatching', ['An egg opens', 'warning'], ['Larvae detected', 'danger']],
  'Egg Protection': ['guarded', ['Drones circling the eggs', 'danger']],
  'Leaving the Shell': ['crew', ['Scanning crew for infection', 'warning']],
  'The Queen Awakens': ['queen', ['Queen signature detected', 'danger']],
  'Protect & Serve': ['queen', ['Drones answering the Queen', 'danger']],
};

const QUEEN_DEAD: Record<string, [Picture, ...Line[]]> = {
  'The Queen Awakens': ['flatline', ['No response', '']],
  'Protect & Serve': ['flatline', ['No Queen signal', ''], ['Drones still moving', 'warning']],
};

export function eventScene(title: string, queenAlive: boolean): EventScene {
  const [picture, ...report] = (!queenAlive && QUEEN_DEAD[title]) || EVENTS[title];
  const lines = timeLines([['Receiving...', ''], ...report]);
  return {
    picture,
    tone: report.some(([, tone]) => tone === 'danger') ? 'danger' : 'warning',
    lines,
    titleAt: lines.at(-1)!.end + 350,
  };
}

const svg = (name: string, viewBox: string, content: string) =>
  '<svg class="event-picture ' + name + '" viewBox="' + viewBox + '" aria-hidden="true">' + content + '</svg>';
const repeat = (count: number, draw: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => draw(i)).join('');
const at = (x: number, y: number, content: string) =>
  '<g transform="translate(' + x + ' ' + y + ')">' + content + '</g>';
/** Delays are part of the whole scene, so a longer report has a slower picture. */
const delay = (part: number) => ' style="animation-delay:calc(var(--length) * ' + part.toFixed(2) + ')"';

/** Flames along the bottom of the whole screen, behind the report. */
function flames() {
  const tongues = (count: number, height: number, name: string) =>
    '<g class="' +
    name +
    '">' +
    repeat(count, (i) => {
      const h = height * (0.7 + ((i * 7) % 5) * 0.1);
      return at(
        Math.round((1200 / (count - 1)) * i),
        420,
        '<path class="flame" style="animation-delay:-' +
          ((i * 37) % 90) / 100 +
          's" d="M-90 0C-105 ' +
          -h * 0.4 +
          ' -30 ' +
          -h * 0.55 +
          ' -12 ' +
          -h +
          'C8 ' +
          -h * 0.75 +
          ' 38 ' +
          -h * 0.7 +
          ' 34 ' +
          -h * 0.45 +
          'C70 ' +
          -h * 0.5 +
          ' 102 ' +
          -h * 0.25 +
          ' 90 0Z"/>',
      );
    }) +
    '</g>';
  return (
    '<svg class="event-fire" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g class="fire-rise">' +
    tongues(11, 390, 'fire-back') +
    tongues(14, 270, 'fire-middle') +
    tongues(17, 130, 'fire-front') +
    '</g></svg>'
  );
}

/** A panel of ship systems that go out one after another. */
const failure = () =>
  svg(
    'event-systems',
    '0 0 300 90',
    repeat(12, (i) => {
      const order = (i * 5) % 12;
      return at(
        (i % 6) * 50 + 3,
        Math.floor(i / 6) * 46 + 2,
        '<rect class="system-frame" width="44" height="40"/><g class="system-light"' +
          delay(0.15 + order * 0.055) +
          '><rect x="6" y="7" width="32" height="6"/><rect x="6" y="18" width="' +
          (14 + ((i * 7) % 18)) +
          '" height="5"/><rect x="6" y="28" width="' +
          (12 + ((i * 11) % 20)) +
          '" height="5"/></g>',
      );
    }),
  );

const heat = (cells: number) =>
  svg(
    'event-heat',
    '0 0 300 60',
    repeat(
      15,
      (i) =>
        '<rect class="heat-frame" x="' +
        (i * 20 + 1) +
        '" y="' +
        (40 - i * 2.6) +
        '" width="16" height="' +
        (18 + i * 2.6) +
        '"/>' +
        (i < cells
          ? '<rect class="heat-cell ' +
            (i < 6 ? '' : i < 10 ? 'warning' : 'danger') +
            '"' +
            delay(0.05 + (i / cells) * 0.8) +
            ' x="' +
            (i * 20 + 1) +
            '" y="' +
            (40 - i * 2.6) +
            '" width="16" height="' +
            (18 + i * 2.6) +
            '"/>'
          : ''),
    ),
  );

/** Contacts come from the edge of the tracker towards you. */
const contacts = () =>
  svg(
    'event-contacts',
    '0 0 200 108',
    '<g class="tracker-grid"><path d="M8 102a92 92 0 0 1 184 0Z"/><path d="M39 102a61 61 0 0 1 122 0M69 102a31 31 0 0 1 62 0M100 102V10M100 102 35 37M100 102l65-65"/></g><path class="stage-ping" d="M8 102a92 92 0 0 1 184 0"/><path class="stage-ping late" d="M8 102a92 92 0 0 1 184 0"/>' +
      [15, 42, 63, 88, 112, 139, 164]
        .map((angle, i) => {
          const near = 34 + ((i * 13) % 24);
          const x = Math.cos((angle * Math.PI) / 180);
          const y = Math.sin((angle * Math.PI) / 180);
          const far = 86 - near;
          return at(
            Math.round(100 + x * near),
            Math.round(102 - y * near),
            '<circle class="contact" r="4.5" style="--x:' +
              (x * far).toFixed(1) +
              'px;--y:' +
              (-y * far).toFixed(1) +
              'px;animation-delay:calc(var(--length) * ' +
              (0.08 + ((i * 3) % 7) * 0.05).toFixed(2) +
              ')"/>',
          );
        })
        .join(''),
  );

const EGG_PLACES = [
  [-62, 6],
  [-40, -9],
  [-21, 9],
  [21, 9],
  [40, -9],
  [62, 6],
  [0, -3],
];
const eggs = (name: string, extra = '') =>
  svg(
    'event-eggs ' + name,
    '-105 -42 210 84',
    EGG_PLACES.map(([x, y], i) =>
      at(
        x,
        y,
        '<g class="egg' + (i === 6 ? ' first' : '') + '" style="animation-delay:-' + i * 0.17 + 's">' + EGG + '</g>',
      ),
    ).join('') + extra,
  );
const drones = () =>
  repeat(
    3,
    (i) =>
      '<g transform="scale(1 0.38)"><g class="orbit" style="--turn:' +
      i * 120 +
      'deg"><path class="drone" d="M86 -16 102 0 86 16 91 0Z"/></g></g>',
  );

/** Four people and a scanner: everyone is checked, nobody is named. */
const crew = () =>
  svg(
    'event-crew',
    '0 0 240 96',
    repeat(4, (i) =>
      at(
        i * 60 + 30,
        0,
        '<circle cx="0" cy="17" r="9"/><path d="M-18 90V52C-18 37 -10 31 0 31S18 37 18 52V90M-9 90V56M9 90V56"/>',
      ),
    ) + '<g class="crew-scan"><path class="scan-glow" d="M-26 4H0V94H-26Z"/><path class="scan-line" d="M0 4V94"/></g>',
  );

/** A flat line that starts to beat, harder each time. */
function pulse(alive: boolean) {
  const beat = (size: number) =>
    'l6 ' +
    -5 * size +
    ' 6 ' +
    5 * size +
    'h6l5 ' +
    6 * size +
    ' 7 ' +
    -34 * size +
    ' 8 ' +
    46 * size +
    ' 6 ' +
    -18 * size;
  const path = 'M0 42H55' + (alive ? beat(0.3) + 'h22' + beat(0.6) + 'h20' + beat(0.95) : '') + 'H300';
  return svg('event-pulse' + (alive ? '' : ' flat'), '0 0 300 74', '<path pathLength="100" d="' + path + '"/>');
}

const PICTURES: Record<Picture, () => string> = {
  fire: flames,
  blast: flames,
  failure,
  heat: () => heat(12) + '<p class="event-degrees" data-degrees></p>',
  overheat: () => heat(15) + '<p class="event-degrees" data-degrees></p>',
  contacts,
  hatching: () => eggs('hatching'),
  guarded: () => eggs('guarded', drones()),
  crew,
  queen: () => pulse(true),
  flatline: () => pulse(false),
};

export const eventPicture = (event: EventScene) => PICTURES[event.picture]();

/** Unreadable signal in place of the name until the report is finished. */
export function drawEvent(stage: HTMLElement, event: EventScene, title: string, time: number, still: boolean) {
  const heading = stage.querySelector('[data-title]')!;
  const known = time >= event.titleAt;
  const tick = Math.floor(time / 90);
  const text = known || still ? title : title.replace(/\S/g, (_, i: number) => '#/<>%=+*'[(tick * 3 + i * 5) % 8]);
  if (heading.textContent !== text) heading.textContent = text;
  heading.classList.toggle('known', known);
  const degrees = stage.querySelector('[data-degrees]');
  if (!degrees) return;
  const part = still ? 1 : Math.min(1, time / (event.titleAt * 0.9));
  const value = Math.round(80 + part ** 1.6 * (event.picture === 'overheat' ? 1160 : 540)) + ' °C';
  if (degrees.textContent !== value) degrees.textContent = value;
}
