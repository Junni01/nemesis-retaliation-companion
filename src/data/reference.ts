import objectives from './objectives.json';
import procedures from './procedures.json';
import rooms from './rooms.json';
import setup from './setup.json';

interface Note {
  source: string;
  text: string;
}
/** A room or Objective in the reference screens. */
export interface ReferenceEntry {
  title: string;
  group: string;
  text: string;
  notes: Note[];
  number?: string;
  computer?: string;
  items?: string;
  commonRules?: Note[];
  players?: string;
}
export const ROOM_REFERENCE: ReferenceEntry[] = rooms;
export const OBJECTIVE_REFERENCE: ReferenceEntry[] = objectives;
/** Title and steps. */
export const SETUP_SECTIONS = setup as [string, string[]][];
/** Title, rulebook page, steps, and a source when it is not the rulebook. */
export const PROCEDURES = procedures as unknown as Record<string, [string, number, string[], string?]>;
