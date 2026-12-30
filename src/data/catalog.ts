// Card text from the pinned Nemesis Retaliation Data snapshot. See data attribution.
import type { AttackCard, Catalog, EventCard, ExplorationCard, QueenCard } from '../game/types';
import attackCards from './attack-cards.json';
import eventCards from './event-cards.json';
import explorationCards from './exploration-cards.json';
import intruderBoards from './intruder-boards.json';
import queenCards from './queen-cards.json';

// Key order sets the shuffle order of a new game.
export const CATALOG: Catalog = {
  event: eventCards as EventCard[],
  explore: explorationCards as ExplorationCard[],
  attack: attackCards as AttackCard[],
  queen: queenCards as QueenCard[],
};

export const MANUAL_EXAMPLES: any[] = [
  ...intruderBoards,
  ...CATALOG.queen,
  ...CATALOG.attack,
  ...CATALOG.event,
  ...CATALOG.explore,
];

for (const c of CATALOG.explore)
  c.text =
    (c.roomType === 'ABC' ? 'Place an A/B/C room matching your section.' : 'Place a “?” room tile.') +
    '\n\nMatch the diagram to the map orientation. Do not add corridors outside the facility or leading into existing rooms. Do not duplicate existing Noise markers. Place corridor door slots toward the new room.\nIf moving cautiously, place 1 Secure token in the room.\n\nENTRANCE EFFECT\n' +
    c.entrance +
    '\n\nSkip entrance effects only when explicitly instructed.';
