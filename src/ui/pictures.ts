import { art, hexagon, pathHTML, Pixels } from './pixels';

/** A heartbeat on a monitor: a dim trace with a bright part running along it. Level 0 is a flat line. */
export function vitalsHTML(level: number, width: number, height: number, beats: number, name = '') {
  const base = Math.round(height * 0.62),
    at = (beat: number, x: number, y: number) =>
      [((beat + x / 60) * width) / beats, base - (y / 48) * height * level] as const,
    beat = [
      [16, 0],
      [20, 5],
      [24, 0],
      [28, 0],
      [32, -7],
      [37, 26],
      [42, -14],
      [46, 0],
    ],
    trace = new Pixels().lines([
      [0, base],
      ...Array.from({ length: level ? beats : 0 }, (_, i) => beat.map(([x, y]) => at(i, x, y))).flat(),
      [width - 1, base],
    ]);
  return (
    '<svg class="vitals' +
    (level ? '' : ' flat') +
    (name ? ' ' + name : '') +
    '" viewBox="0 0 ' +
    width +
    ' ' +
    height +
    '" aria-hidden="true">' +
    pathHTML(trace) +
    pathHTML(trace, 'vitals-pulse') +
    '</svg>'
  );
}

/** One jaw around x = 0, drawn from its outer edge towards the teeth. */
function jaw(half: number, teeth: [x: number, width: number, length: number][]) {
  const columns = Array.from({ length: half * 2 + 1 }, (_, i) => i - half),
    outer = (x: number) => Math.round(13 * (x / half) ** 2),
    inner = (x: number) => Math.round(10 + 8 * (x / half) ** 2),
    edge = [...columns.map((x) => [x, outer(x)] as const), ...columns.reverse().map((x) => [x, inner(x)] as const)],
    picture = new Pixels().fill(edge, 0.5).outline(edge);
  for (const [x, width, length] of teeth) {
    const tooth = [
      [x - width, inner(x - width)],
      [x + width, inner(x + width)],
      [x, inner(x) + length],
    ] as const;
    picture.fill(tooth).outline(tooth);
  }
  return picture;
}
export const JAWS =
  '<svg class="stage-jaws" viewBox="-44 -32 88 64" aria-hidden="true"><g transform="translate(0 -31)"><g class="jaw upper">' +
  pathHTML(
    jaw(40, [
      [-31, 2, 6],
      [-22, 3, 15],
      [-13, 2, 7],
      [-5, 2, 6],
      [5, 2, 6],
      [13, 2, 7],
      [22, 3, 15],
      [31, 2, 6],
    ]),
  ) +
  '</g></g><g transform="translate(0 30) scale(1 -1)"><g class="jaw lower">' +
  pathHTML(
    jaw(34, [
      [-26, 2, 5],
      [-16, 3, 12],
      [-9, 2, 6],
      [0, 2, 6],
      [9, 2, 6],
      [16, 3, 12],
      [26, 2, 5],
    ]),
  ) +
  '</g></g></svg>';

/** A room with unknown rooms around it. */
export const HEX_MAP =
  '<svg class="hex-map" viewBox="0 0 120 120" aria-hidden="true">' +
  [0, 60, 120, 180, 240, 300]
    .map((a) => {
      const [x, y] = [59.5 + 34 * Math.cos((a * Math.PI) / 180), 59.5 + 34 * Math.sin((a * Math.PI) / 180)];
      return pathHTML(new Pixels().outline(hexagon(17, x, y), 2), 'unknown');
    })
    .join('') +
  pathHTML(new Pixels().fill(hexagon(13, 59.5, 59.5), 0.3), 'here-floor') +
  pathHTML(new Pixels().outline(hexagon(17, 59.5, 59.5)).outline(hexagon(16, 59.5, 59.5)), 'here') +
  '</svg>';

/** Small arrows for texts: the font has none. */
const arrow = (rows: string, width: number) => {
  const d = art(rows).path();
  return '<svg class="arrow" viewBox="0 0 ' + width + ' 9" aria-hidden="true"><path d="' + d + '"/></svg>';
};
export const ARROW = arrow(
  '.......#... .......##.. .......###. ########### ########### .......###. .......##.. .......#...',
  11,
);
const TURN = [
  '...#......',
  '..##......',
  '.########.',
  '..##....##',
  '...#.....#',
  '.........#',
  '........##',
  '...######.',
];
export const TURN_LEFT = arrow(TURN.join(' '), 10);
export const TURN_RIGHT = arrow(TURN.map((row) => [...row].reverse().join('')).join(' '), 10);
