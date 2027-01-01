import { EGG } from './nest';
import { ICONS } from './html';
import { art, cosine, DITHER, pathHTML, Pixels, sine } from './pixels';
import { wave } from './radar';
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

/** Fire along the bottom of the whole screen, behind the report. */
const flames = () => '<canvas class="event-fire" data-fire aria-hidden="true"></canvas>';
const BLOCK = 6;
let heat = new Float32Array(0);

/** Heat climbs from tongues along the bottom row, sways and cools on its way up. */
function drawFire(canvas: HTMLCanvasElement, part: number, time: number, still: boolean) {
  const context = canvas.getContext?.('2d');
  if (!context) return;
  if (!canvas.width || !canvas.dataset.steps) {
    canvas.dataset.steps = '0';
    canvas.width = Math.ceil(canvas.clientWidth / BLOCK);
    canvas.height = Math.ceil(canvas.clientHeight / BLOCK);
    heat = new Float32Array(canvas.width * canvas.height);
  } else if (still) return;
  const { width, height } = canvas,
    // The same speed on a slow device: as many steps as the time that has passed.
    due = still ? height * 2 : Math.floor(time / 9),
    done = Number(canvas.dataset.steps),
    cooling = 1.5 / (height * (0.3 + 0.7 * part));
  canvas.dataset.steps = String(due);
  for (let step = Math.max(done, due - height * 2); step < due; step++) {
    for (let x = 0; x < width; x++)
      heat[(height - 1) * width + x] = 0.72 + 0.28 * Math.sin(x / 3.1 + step / 23) * Math.sin(x / 7.3 - step / 31);
    for (let y = 1; y < height; y++)
      for (let x = 0; x < width; x++) {
        const sway = Math.floor(Math.random() * 3),
          to = Math.min(width - 1, Math.max(0, x + 1 - sway));
        heat[(y - 1) * width + to] = Math.max(
          0,
          heat[y * width + x] - (sway & 1 ? cooling * 2 * Math.random() : 0) * 2,
        );
      }
  }
  const image = context.createImageData(width, height);
  heat.forEach((value, i) => {
    const shade = (DITHER[(Math.floor(i / width) & 3) * 4 + ((i % width) & 3)] + 0.5) / 16,
      level = Math.floor(value * 4.2 + shade * 0.8 - 0.3);
    if (level > 0) image.data.set(FIRE[Math.min(FIRE.length, level) - 1], i * 4);
  });
  context.putImageData(image, 0, 0);
}
const FIRE = [
  [20, 78, 43, 255],
  [31, 122, 66, 255],
  [56, 185, 106, 255],
  [74, 227, 127, 255],
];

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

const gauge = (cells: number) =>
  svg(
    'event-heat',
    '0 0 300 60',
    repeat(
      15,
      (i) =>
        '<rect class="heat-frame" x="' +
        (i * 20 + 1) +
        '" y="' +
        (40 - Math.round(i * 2.6)) +
        '" width="16" height="' +
        (18 + Math.round(i * 2.6)) +
        '"/>' +
        (i < cells
          ? '<rect class="heat-cell ' +
            (i < 6 ? '' : i < 10 ? 'warning' : 'danger') +
            '"' +
            delay(0.05 + (i / cells) * 0.8) +
            ' x="' +
            (i * 20 + 1) +
            '" y="' +
            (40 - Math.round(i * 2.6)) +
            '" width="16" height="' +
            (18 + Math.round(i * 2.6)) +
            '"/>'
          : ''),
    ),
  );

/** Contacts come from the edge of the tracker towards you. */
const contacts = () => {
  const ring = (r: number) => pathHTML(new Pixels().ring(50, 52, r, 1, true)),
    grid = new Pixels().ring(50, 52, 46, 1, true).ring(50, 52, 31, 1, true).ring(50, 52, 16, 1, true);
  grid.line([4, 52], [96, 52]).line([50, 52], [50, 6], 1).line([50, 52], [18, 20], 1).line([50, 52], [82, 20], 1);
  return svg(
    'event-contacts',
    '0 0 101 54',
    pathHTML(grid, 'tracker-grid') +
      wave([10, 16, 22, 28, 34, 40, 46].map(ring), 'stage-ping') +
      [15, 42, 63, 88, 112, 139, 164]
        .map((angle, i) => {
          const near = 17 + ((i * 7) % 12),
            far = 43 - near;
          return (
            '<path class="contact" d="' +
            new Pixels().disc(50 + cosine(angle) * near, 52 - sine(angle) * near, 2).path() +
            '" style="--x:' +
            Math.round(cosine(angle) * far) +
            'px;--y:' +
            Math.round(-sine(angle) * far) +
            'px;animation-delay:calc(var(--length) * ' +
            (0.08 + ((i * 3) % 7) * 0.05).toFixed(2) +
            ')"/>'
          );
        })
        .join(''),
  );
};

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
/** They circle the eggs: left and right at one pace, up and down at the same pace a quarter later. */
const DRONE = pathHTML(art(ICONS.drone, -8, -8), 'drone', 1.5);
const drones = () =>
  repeat(3, (i) => {
    const turn = i * 120 + 20;
    return (
      '<g class="orbit-x" style="--x:' +
      Math.round(88 * cosine(turn)) +
      'px;--part:' +
      (turn / 360).toFixed(3) +
      '"><g class="orbit-y" style="--y:' +
      Math.round(32 * sine(turn)) +
      'px">' +
      DRONE +
      '</g></g>'
    );
  });

/** Four people and a scanner: everyone is checked, nobody is named. */
const PERSON = pathHTML(
  art(
    '....###.... ...#####... ...#####... ....###.... ........... .#########. ########### ##.#####.## ##.#####.## ##.#####.## ##.#####.## ...#####... ...##.##... ...##.##... ...##.##... ...##.##... ...##.##... ..###.###..',
    -5,
    0,
  ),
  '',
  4,
);
const crew = () =>
  svg(
    'event-crew',
    '0 0 240 80',
    repeat(4, (i) => at(i * 60 + 28, 4, PERSON)) +
      '<g class="crew-scan"><path class="scan-glow" d="M-24 0H0V80H-24Z"/><path class="scan-line" d="M0 0H4V80H0Z"/></g>',
  );

/** A flat line that starts to beat, harder each time. */
function pulse(alive: boolean) {
  const trace = new Pixels();
  let x = 0;
  const go = (...steps: [number, number][]) => {
    for (const [dx, y] of steps) trace.line([x, last], [(x += dx), (last = y)]);
  };
  let last = 24;
  go([26, 24]);
  if (alive)
    for (const size of [0.3, 0.6, 0.95])
      go(
        [3, 24 - 3 * size],
        [3, 24],
        [3, 24],
        [2, 24 + 4 * size],
        [3, 24 - 22 * size],
        [4, 24 + 13 * size],
        [3, 24],
        [10, 24],
      );
  go([149 - x, 24]);
  return svg('event-pulse' + (alive ? '' : ' flat'), '0 0 150 40', pathHTML(trace));
}

const PICTURES: Record<Picture, () => string> = {
  fire: flames,
  blast: flames,
  failure,
  heat: () => gauge(12) + '<p class="event-degrees" data-degrees></p>',
  overheat: () => gauge(15) + '<p class="event-degrees" data-degrees></p>',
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
  const fire = stage.querySelector<HTMLCanvasElement>('[data-fire]');
  if (fire) drawFire(fire, Math.min(1, time / event.titleAt), time, still);
  const degrees = stage.querySelector('[data-degrees]');
  if (!degrees) return;
  const part = still ? 1 : Math.min(1, time / (event.titleAt * 0.9));
  const value = Math.round(80 + part ** 1.6 * (event.picture === 'overheat' ? 1160 : 540)) + ' °C';
  if (degrees.textContent !== value) degrees.textContent = value;
}
