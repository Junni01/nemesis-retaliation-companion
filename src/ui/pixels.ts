/** Drawing in blocks: every picture sits on a fixed grid, as on a screen that has no smooth lines. */
type Point = readonly [number, number];

/** 4 × 4 ordered pattern (0–15) that mixes lit and dark blocks into shades. */
export const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export const sine = (degrees: number) => Math.sin((degrees * Math.PI) / 180);
export const cosine = (degrees: number) => Math.cos((degrees * Math.PI) / 180);

/** Blocks may have negative positions, so a picture can be drawn around its middle. */
export class Pixels {
  private rows = new Map<number, Set<number>>();

  set(x: number, y: number) {
    const row = Math.round(y);
    if (!this.rows.has(row)) this.rows.set(row, new Set());
    this.rows.get(row)!.add(Math.round(x));
    return this;
  }

  /** `dash` lights that many blocks, then skips as many. */
  line([x1, y1]: Point, [x2, y2]: Point, dash = 0) {
    const steps = Math.max(1, Math.round(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
    for (let i = 0; i <= steps; i++)
      if (!dash || Math.floor(i / dash) % 2 === 0) this.set(x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps);
    return this;
  }

  lines(points: readonly Point[], dash = 0) {
    points.slice(1).forEach((point, i) => this.line(points[i], point, dash));
    return this;
  }

  outline(points: readonly Point[], dash = 0) {
    return this.lines([...points, points[0]], dash);
  }

  /** `shade` is the share of lit blocks, from 0 to 1. */
  fill(points: readonly Point[], shade = 1) {
    const xs = points.map((p) => p[0]),
      ys = points.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++)
      for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++)
        if (inside(points, x, y) && DITHER[(y & 3) * 4 + (x & 3)] < shade * 16) this.set(x, y);
    return this;
  }

  /** A round dot, or a ring when it has a hole. */
  disc(r: number, x: number, y: number, hole = -1) {
    for (let row = Math.ceil(y - r); row <= y + r; row++)
      for (let column = Math.ceil(x - r); column <= x + r; column++) {
        const distance = Math.hypot(column - x, row - y);
        if (distance <= r && distance > hole) this.set(column, row);
      }
    return this;
  }

  /** Clears every block inside this shape. */
  cut(points: readonly Point[]) {
    for (const [y, row] of this.rows) for (const x of row) if (inside(points, x, y)) row.delete(x);
    return this;
  }

  /** One SVG path; neighbouring blocks on a row are joined. `size` is the width of a block. */
  path(size = 1) {
    let d = '';
    for (const [y, row] of [...this.rows].sort(([a], [b]) => a - b)) {
      const xs = [...row].sort((a, b) => a - b);
      for (let i = 0; i < xs.length;) {
        const from = i++;
        while (i < xs.length && xs[i] === xs[i - 1] + 1) i++;
        const width = (i - from) * size;
        d += 'M' + xs[from] * size + ' ' + y * size + 'h' + width + 'v' + size + 'h' + -width + 'z';
      }
    }
    return d;
  }
}

function inside(points: readonly Point[], x: number, y: number) {
  let odd = false;
  points.forEach(([x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) odd = !odd;
  });
  return odd;
}

/** A picture typed as text: # is a lit block. */
export function art(rows: string, left = 0, top = 0) {
  const picture = new Pixels();
  rows
    .trim()
    .split(/\s+/)
    .forEach((row, y) => [...row].forEach((block, x) => block === '#' && picture.set(left + x, top + y)));
  return picture;
}

/** A hexagon with a corner at the top. */
export const hexagon = (r: number, x = 0, y = 0, turn = 0): Point[] =>
  [30, 90, 150, 210, 270, 330].map((a) => [x + r * cosine(a + turn), y + r * sine(a + turn)]);

export const pathHTML = (pixels: Pixels, name = '', size = 1) =>
  '<path' + (name ? ' class="' + name + '"' : '') + ' d="' + pixels.path(size) + '"/>';
