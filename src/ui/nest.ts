import type { GameState, Result } from '../game/types';
import { TOKENS } from '../data/tokens';
import { art, pathHTML } from './pixels';
import { timeLines, type Tone, type TypedLine } from './typing';

/** Bag development, shown as a scan of the nest: one egg for each token in the bag. */
export interface Nest {
  type: string;
  /** Eggs before the draw, and how many are added after it. */
  eggs: number;
  added: number;
  drawn: number;
  /** A Blank goes back into the bag. */
  returns: boolean;
  lines: TypedLine[];
}

/** One egg, drawn around its middle. */
const HALVES = '....## ...#.. ..#... ..#... .#.... .#.... #..... #..... #..... #..... .#.... ..#... ...###';
const SIZE = 1.7;
export const EGG =
  pathHTML(
    art('..###.. .#####. .#####. ####### ####### ####### ####### ####### ####### .#####. ..###..', -3, -5),
    'egg-body',
    SIZE,
  ) +
  pathHTML(art('.###. ##### ##### ##### .###.', -2, -1), 'egg-core', SIZE) +
  pathHTML(art(HALVES, -5, -6), 'egg-shell left', SIZE) +
  pathHTML(
    art(
      HALVES.split(' ')
        .map((row) => [...row].reverse().join(''))
        .join(' '),
      0,
      -6,
    ),
    'egg-shell right',
    SIZE,
  );

const LOCKED = 2100;
const OPENED = 2500;
const SCAN_STEPS = 14;

export function nestFor(r: Result, s: GameState): Nest {
  const type = TOKENS[r.tokenId!].type;
  const added = r.added?.count ?? 0;
  const returns = type === 'Blank';
  const eggs = s.bag.length - added + (returns ? 0 : 1);
  const found: Record<string, [string, Tone]> = {
    Blank: ['No life signs', ''],
    Larva: ['Larva maturing', 'warning'],
    Adult: ['Adult detected', 'warning'],
    Drone: ['Drone detected', 'warning'],
    Queen: r.pending ? ['Queen signal', 'danger'] : ['Queen signal lost', ''],
  };
  const lines = [found[type]];
  if (r.pending) lines.push(['Is she on the map?', 'danger']);
  else {
    const name = r.added!.type;
    const plural = added === 1 ? name : name === 'Larva' ? 'Larvae' : name + 's';
    if (added && name === 'Queen')
      lines.push([added + ' Queen signal' + (added === 1 ? '' : 's') + ' added', 'danger']);
    else if (added) lines.push([added + ' ' + plural + (added === 1 ? ' joins' : ' join') + ' the hive', 'warning']);
    if (added < 2) lines.push(['Reserve empty: ' + (added ? 'only 1' : 'none') + ' added', 'warning']);
    lines.push(['Hive size: ' + s.bag.length, '']);
  }
  return {
    type,
    eggs,
    added,
    returns,
    // Any egg will do: tokens in the bag have no order.
    drawn: Date.now() % eggs,
    lines: [...timeLines([['Scanning the nest...', '']]), ...timeLines(lines, OPENED)],
  };
}

export function nestHTML(nest: Nest) {
  const total = nest.eggs + nest.added;
  // Eggs spiral out from the middle, and shrink a little as the bag fills up.
  const size = Math.min(1.5, 80 / (12.6 * Math.sqrt(total) + 11));
  const egg = (i: number) => {
    const angle = i * 2.39996;
    const distance = 12.6 * Math.sqrt(i + 0.5);
    const x = Math.cos(angle) * distance * 1.45;
    const y = Math.sin(angle) * distance;
    return (
      '<g data-egg="' +
      i +
      '" transform="translate(' +
      x.toFixed(1) +
      ' ' +
      y.toFixed(1) +
      ')"><g class="egg" style="animation-delay:-' +
      ((i * 37) % 60) / 100 +
      's">' +
      EGG +
      '</g></g>'
    );
  };
  const order = Array.from({ length: total }, (_, i) => i).filter((i) => i !== nest.drawn);
  return (
    '<svg class="nest ' +
    nest.lines[2].tone +
    '" viewBox="-130 -82 260 164"><g transform="scale(' +
    size.toFixed(2) +
    ')">' +
    [...order, nest.drawn].map(egg).join('') +
    '</g></svg>'
  );
}

/** The scan jumps between eggs, slows down and stops on the drawn one. */
function scannedEgg(nest: Nest, time: number) {
  if (time >= LOCKED) return nest.drawn;
  const step = Math.floor(SCAN_STEPS * (1 - (1 - time / LOCKED) ** 2));
  return (nest.drawn + (SCAN_STEPS - step) * 5) % nest.eggs;
}

export function drawNest(stage: HTMLElement, nest: Nest, time: number, still: boolean) {
  // The first line is the scan, the second the token found, and the third what it does to the bag.
  const effect = nest.lines[2];
  const settled = time >= effect.from;
  const grown = time >= effect.start;
  const target = still && time < LOCKED ? -1 : scannedEgg(nest, time);
  stage.querySelectorAll('[data-egg]').forEach((egg) => {
    const i = Number(egg.getAttribute('data-egg'));
    const drawn = i === nest.drawn;
    egg.classList.toggle('scanned', i === target && !settled);
    egg.classList.toggle('open', drawn && time >= OPENED && !(settled && nest.returns));
    egg.classList.toggle('gone', drawn && settled && !nest.returns);
    egg.classList.toggle('unborn', i >= nest.eggs && !grown);
    egg.classList.toggle('born', i >= nest.eggs && grown);
  });
  const count = nest.eggs - (settled && !nest.returns ? 1 : 0) + (grown ? nest.added : 0);
  const text = 'Eggs ' + count;
  const label = stage.querySelector('[data-count]')!;
  if (label.textContent !== text) label.textContent = text;
  const found = stage.querySelector('[data-found]')!;
  const name = time >= OPENED ? nest.type : '';
  if (found.textContent !== name) {
    found.textContent = name;
    found.className = 'nest-found ' + nest.lines[1].tone;
  }
}
