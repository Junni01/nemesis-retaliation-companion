import { art, Pixels } from './pixels';

/** 16 × 16 blocks each. */
export const ICONS = {
  explore: `
    .......##.......
    .....##..##.....
    ...##......##...
    .##..........##.
    .#............#.
    .#.....##.....#.
    .#.....##.....#.
    .#...######...#.
    .#...######...#.
    .#.....##.....#.
    .#.....##.....#.
    .#............#.
    .##..........##.
    ...##......##...
    .....##..##.....
    .......##.......`,
  attack: `
    ..############..
    .##############.
    ################
    ################
    ####.##..##.####
    .##...#..#...##.
    .##..........##.
    ..#..........#..
    .....#....#.....
    #....#....#....#
    ##..##.##.##..##
    ###.###..###.###
    ################
    .##############.
    ..############..
    ....########....`,
  marker: `
    .......##.......
    .......##.......
    ......#..#......
    ......#..#......
    .....#....#.....
    .....#....#.....
    ....#......#....
    ....#......#....
    ...#..#..#..#...
    ...#.#....#.#...
    ..#..#.##.#..#..
    ..#..#.##.#..#..
    .#...#....#...#.
    .#....#..#....#.
    #..............#
    ################`,
  hazard: `
    .......##.......
    .......##.......
    ......#..#......
    ......#..#......
    .....#....#.....
    .....#.##.#.....
    ....#..##..#....
    ....#..##..#....
    ...#...##...#...
    ...#...##...#...
    ..#....##....#..
    ..#..........#..
    .#.....##.....#.
    .#.....##.....#.
    #..............#
    ################`,
  queen: `
    ................
    .#.....##.....#.
    .##...####...##.
    .##...####...##.
    .###.######.###.
    .##############.
    .##############.
    .##############.
    .##############.
    ..############..
    ..############..
    ................
    ..############..
    ..############..
    ................
    ................`,
  round: `
    .....######.....
    ...##......##...
    ..#..........#..
    .#.....##.....#.
    .#.....##.....#.
    #......##......#
    #......##......#
    #......##......#
    #......######..#
    #......######..#
    #..............#
    .#............#.
    .#............#.
    ..#..........#..
    ...##......##...
    .....######.....`,
  scan: `
    .......##.......
    .......##.......
    ....########....
    ...##......##...
    ..##........##..
    ..#..........#..
    ..#....##....#..
    ###...####...###
    ###...####...###
    ..#....##....#..
    ..#..........#..
    ..##........##..
    ...##......##...
    ....########....
    .......##.......
    .......##.......`,
};

/** A hostile as a contact on the motion tracker: the larger it is, the larger the blip. */
export function contact(type: 'Larva' | 'Adult' | 'Drone' | 'Queen', x = 15.5, y = 15.5) {
  const blip = new Pixels().disc(type === 'Larva' ? 3 : 6.2, x, y);
  if (type === 'Drone' || type === 'Queen') blip.disc(10.5, x, y, 8.5);
  if (type === 'Queen') blip.disc(15.2, x, y, 13.2);
  return blip;
}

const picture = (pixels: Pixels, size: number) =>
  '<svg class="tile-icon" viewBox="0 0 ' +
  size +
  ' ' +
  size +
  '" aria-hidden="true"><path d="' +
  pixels.path() +
  '"/></svg>';
const pictures = {
  ...Object.fromEntries(Object.entries(ICONS).map(([name, rows]) => [name, picture(art(rows), 16)])),
  ...Object.fromEntries(
    (['Larva', 'Adult', 'Drone', 'Queen'] as const).map((type) => [type, picture(contact(type), 32)]),
  ),
} as Record<Picture, string>;
export type Picture = keyof typeof ICONS | Parameters<typeof contact>[0];

export const icon = (name: Picture) => pictures[name];

export function escapeHtml(x: any) {
  return String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}

/** A wide button with a picture: the same rows on every tab. */
export function actionRow(picture: Picture, title: string, action: string, text = '', attributes = '') {
  return (
    '<button class="choice action-row" data-a="' +
    action +
    '"' +
    attributes +
    '>' +
    icon(picture) +
    '<span><b>' +
    title +
    '</b>' +
    (text ? '<small>' + text + '</small>' : '') +
    '</span></button>'
  );
}

export function button(text: string | number, action: string, cls = '') {
  return '<button class="' + cls + '" data-a="' + action + '">' + text + '</button>';
}

/** Find an element that the page always contains. */
export function find<T extends HTMLElement = HTMLElement>(selector: string): T {
  return document.querySelector<T>(selector)!;
}
