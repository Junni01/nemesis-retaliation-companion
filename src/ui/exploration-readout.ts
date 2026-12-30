import type { ExplorationCard } from '../game/types';

export interface ReadoutLine {
  text: string;
  tone: 'warning' | 'danger' | '';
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

/** What the terminal reports about a newly drawn room. Every line comes from the card itself. */
export function explorationReadout(card: ExplorationCard): ReadoutLine[] {
  const lines: [string, ReadoutLine['tone']][] = [
    ['Scanning room...', ''],
    ['Room type: ' + (card.roomType === 'ABC' ? 'A/B/C' : 'unknown'), ''],
    ['Corridors found: ' + card.corridors.length, ''],
  ];
  const noise = card.noiseMarkers.length;
  if (noise) lines.push(['Noise in ' + noise + ' corridor' + (noise === 1 ? '' : 's'), 'warning']);
  if (card.roomMarkers.includes('Malfunction')) lines.push(['Systems offline', 'danger']);
  if (card.roomMarkers.includes('Fire')) lines.push(['Fire detected', 'danger']);
  // Only the instruction: the app cannot know which corridor tiles have doors.
  if (card.entrance.includes('Close all Doors')) lines.push(['Lockdown: close all doors', 'warning']);
  const adults = card.entrance.match(/Place (\d+) Adults/);
  if (adults) lines.push(['Movement behind you: ' + adults[1] + ' Adults', 'danger']);
  if (card.entrance.includes('Hazard')) lines.push(['Warning: Hazard', 'danger']);
  if (card.entrance.includes('Noise roll')) lines.push(['Listening...', 'warning']);

  let time = 0;
  return lines.map(([text, tone]) => {
    const from = time;
    const start = from + PACE[tone].pause;
    time = start + text.length * PACE[tone].letter;
    return { text, tone, from, start, end: time };
  });
}
