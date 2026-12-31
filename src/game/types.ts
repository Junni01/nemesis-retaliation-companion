import type { NOISE_FACES } from './constants';

export type CardKind = 'event' | 'explore' | 'attack' | 'queen';
export type TokenType = 'Blank' | 'Adult' | 'Drone' | 'Larva' | 'Queen';
export type ReserveType = Exclude<TokenType, 'Blank'>;
export type Direction = 'E' | 'SE' | 'SW' | 'W' | 'NW' | 'NE';
export type NoiseFace = (typeof NOISE_FACES)[number];
/** Which effect a bag token is drawn for. */
export type DrawMode = 'Noise marker' | 'Hazard' | 'Bag development';
/** The action whose view is on screen. */
export type TabName = 'noise' | 'marker' | 'attack' | 'explore' | 'queen' | 'hazard' | 'round';
export type LanderStatus = 'track' | 'arriving' | 'landed' | 'destroyed' | 'launched';
export type EndReason = 'time' | 'destroyed' | 'early';
export type Page =
  | 'home'
  | 'setup'
  | 'history'
  | 'settings'
  | 'attack'
  | 'flow'
  | 'result'
  | 'examples'
  | 'lander'
  | 'gameover'
  // Pages from older saves, redirected to home.
  | 'tokenmode'
  | 'queendraw';

interface CardBase {
  id: string;
  title: string;
  text: string;
  source: string;
  manual: boolean;
  reshuffle?: boolean;
  image?: string;
}
export interface EventCard extends CardBase {
  kind: 'event';
  movement: string;
  movementDirections: string[];
  roomMovement: boolean;
  noMovement: boolean;
  main: string;
  secondary: string;
  bagEffect?: 'queens' | 'drones';
}
export interface AttackCard extends CardBase {
  kind: 'attack';
  effects: Record<string, string>;
}
export interface QueenCard extends CardBase {
  kind: 'queen';
  /** Further cards discarded unseen along with this one. */
  extra: number;
  effect: string;
}
export interface ExplorationCard extends CardBase {
  kind: 'explore';
  roomType: 'ABC' | '?';
  corridors: Direction[];
  noiseMarkers: Direction[];
  roomMarkers: string[];
  /** Removed from the game after use. */
  remove: boolean;
  entrance: string;
}
export type Card = EventCard | AttackCard | QueenCard | ExplorationCard;
export interface Catalog {
  event: EventCard[];
  explore: ExplorationCard[];
  attack: AttackCard[];
  queen: QueenCard[];
}
export interface Token {
  id: string;
  type: TokenType;
  back: string;
}

/** The instruction on screen: a drawn card, token or roll, with what has been resolved so far. */
export interface Result {
  kind: string;
  title: string;
  text: string;
  type?: string;
  value?: NoiseFace;
  source?: string | null;
  manual?: boolean;
  image?: string | null;
  /** The tab where it was rolled or drawn. */
  tab?: TabName;
  // Cards
  cardId?: string;
  additionalDiscarded?: number;
  reshuffled?: boolean;
  bagEffect?: string | null;
  bagApplied?: boolean;
  entranceResolved?: boolean;
  ignoreHazard?: boolean;
  // Tokens
  tokenId?: string;
  /** What bag development, or a Blank, put into the bag. */
  added?: { type: ReserveType; count: number };
  back?: string;
  pending?: DrawMode | 'back' | null;
  queenActivated?: boolean;
  queenInstruction?: boolean;
  // Attacks and tokens resolved inside another instruction
  inlineNoise?: boolean;
  inlineAttackType?: string;
  selectInlineAttacker?: boolean;
  [detail: string]: any;
}
export interface AttackSelection {
  page: Page;
  ownsDialog: boolean;
  type?: string;
}
/** Where to return after an interrupting effect. */
export interface ResolutionFrame {
  result: Result | null;
  page: Page;
  attackSelection?: AttackSelection | null;
}
/** Where a chain of noise, Hazard or attack effects began, and returns to when it ends. */
export interface NoiseDialog {
  page: Page;
  result: Result | null;
  depth: number;
  origin?: 'attack';
}
export interface LogEntry {
  text: string;
  time: string;
}
export type Piles = Record<CardKind, string[]>;

/** Everything that is saved. Change `version` and add a migration when its shape changes. */
export interface GameState {
  version: 7;
  sample: true;
  players: number;
  round: number;
  page: Page;
  tab?: TabName;
  /** Index into PHASES during the end of a round, otherwise null. */
  phase: number | null;
  result: Result | null;
  resolutionStack: ResolutionFrame[];
  decks: Piles;
  discards: Piles;
  /** Exploration cards removed from the game. */
  removed: string[];
  bag: string[];
  reserve: Record<ReserveType, string[]>;
  removedTokens: string[];
  lander: { status: LanderStatus; round: number };
  /** Round when the Facility is destroyed; one past the last round means at game end. */
  autodestruction: number | null;
  over: EndReason | null;
  log: LogEntry[];
  eventDrawnRound?: number;
  bagDevelopmentRound?: number;
  attackSelection?: AttackSelection;
  noiseDialog?: NoiseDialog;
  /** No game has been started on this device yet. */
  unstarted?: boolean;
}
