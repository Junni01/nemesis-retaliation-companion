import type { ExplorationCard } from '../game/types';
import { timeLines, type Tone, type TypedLine } from './typing';

/** What the terminal reports about a newly drawn room. Every line comes from the card itself. */
export function explorationReadout(card: ExplorationCard): TypedLine[] {
  const lines: [string, Tone][] = [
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
  return timeLines(lines);
}
