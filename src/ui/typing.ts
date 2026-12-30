export type Tone = 'warning' | 'danger' | '';

export interface TypedLine {
  text: string;
  tone: Tone;
  /** Milliseconds from the start: when the cursor reaches the line, and when typing starts and ends. */
  from: number;
  start: number;
  end: number;
}

// The cursor waits before a line, and waits longer the worse the news is.
const PACE = {
  '': { pause: 120, letter: 22 },
  warning: { pause: 400, letter: 28 },
  danger: { pause: 500, letter: 32 },
};

/** Sets when each line of a report is typed, one after another. */
export function timeLines(lines: [text: string, tone: Tone][], begin = 0): TypedLine[] {
  let time = begin;
  return lines.map(([text, tone]) => {
    const from = time;
    const start = from + PACE[tone].pause;
    time = start + text.length * PACE[tone].letter;
    return { text, tone, from, start, end: time };
  });
}
