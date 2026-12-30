import type { Card, CardKind, GameState, Piles } from './types';
import { CATALOG } from '../data/catalog';
import { TOKENS, initialTokens } from '../data/tokens';
import { LANDER_ROUND, LANDER_STATES, LAST_ROUND } from './constants';
import { shuffle } from './util';

export function migrateTokens(state: any) {
  if (state?.version !== 1) return state;
  let t = initialTokens(state.players);
  return {
    ...state,
    ...t,
    version: 2,
    result: state.result?.kind === 'token' ? null : state.result,
    page: state.result?.kind === 'token' ? 'home' : state.page,
    log: [
      {
        text: 'Installed exact 40-token inventory. Reset legacy placeholder bag to starting composition; card progress retained.',
        time: new Date().toISOString(),
      },
      ...state.log,
    ],
  };
}

export function migrateQueen(state: any) {
  state = migrateTokens(state);
  if (state?.version !== 2) return state;
  let ids = CATALOG.queen.map((c) => c.id),
    dead = state.decks.queen.length === 0;
  return {
    ...state,
    version: 3,
    decks: { ...state.decks, queen: dead ? [] : shuffle(ids) },
    discards: { ...state.discards, queen: dead ? ids : [] },
    result: state.result?.kind === 'queen' ? null : state.result,
    page: state.result?.kind === 'queen' ? 'home' : state.page,
    log: [
      {
        text: dead
          ? 'Installed real Queen deck; Queen remains dead.'
          : 'Installed complete 12-card Queen deck; placeholder Queen pile reset. Other progress retained.',
        time: new Date().toISOString(),
      },
      ...state.log,
    ],
  };
}

export function migrateAttack(state: any) {
  state = migrateQueen(state);
  if (state?.version !== 3) return state;
  return {
    ...state,
    version: 4,
    decks: { ...state.decks, attack: shuffle(CATALOG.attack.map((c) => c.id)) },
    discards: { ...state.discards, attack: [] },
    result: state.result?.kind === 'attack' ? null : state.result,
    page: state.result?.kind === 'attack' ? 'home' : state.page,
    log: [
      {
        text: 'Installed complete 20-card Intruder Attack deck; placeholder Attack deck reset. Other progress retained.',
        time: new Date().toISOString(),
      },
      ...state.log,
    ],
  };
}

export function migrateEvent(state: any) {
  state = migrateAttack(state);
  if (state?.version !== 4) return state;
  return {
    ...state,
    version: 5,
    decks: { ...state.decks, event: shuffle(CATALOG.event.map((c) => c.id)) },
    discards: { ...state.discards, event: [] },
    result: state.result?.kind === 'event' ? null : state.result,
    page: state.result?.kind === 'event' ? 'home' : state.page,
    log: [
      {
        text: 'Installed complete 20-card Event deck; placeholder Event deck reset. Other progress retained.',
        time: new Date().toISOString(),
      },
      ...state.log,
    ],
  };
}

export function migrateExploration(state: any) {
  state = migrateEvent(state);
  if (state?.version !== 5) return state;
  return {
    ...state,
    version: 6,
    decks: { ...state.decks, explore: shuffle(CATALOG.explore.map((c) => c.id)) },
    discards: { ...state.discards, explore: [] },
    removed: [],
    result: state.result?.kind === 'explore' ? null : state.result,
    page: state.result?.kind === 'explore' ? 'home' : state.page,
    log: [
      {
        text: 'Installed complete 12-card Exploration deck; placeholder Exploration deck and removals reset. Other progress retained.',
        time: new Date().toISOString(),
      },
      ...state.log,
    ],
  };
}

export function upgradeResolution(state: any) {
  if (state?.version !== 6) return state;
  return { ...state, version: 7, resolutionStack: [] };
}

export function migrate(state: any): GameState {
  return upgradeResolution(migrateExploration(state));
}

export function fresh(players = 2): GameState {
  return {
    version: 7,
    resolutionStack: [],
    sample: true,
    players,
    round: 1,
    page: 'home',
    phase: null,
    result: null,
    decks: Object.fromEntries(
      Object.entries(CATALOG).map(([k, v]: [string, Card[]]) => [k, shuffle(v.map((x) => x.id))]),
    ) as Piles,
    discards: { event: [], explore: [], attack: [], queen: [] },
    removed: [],
    ...initialTokens(players),
    lander: { status: 'track', round: LANDER_ROUND },
    autodestruction: null,
    over: null,
    log: [],
  };
}

export function validTrack(s: any) {
  const l = s.lander,
    a = s.autodestruction;
  return (
    (!l || (LANDER_STATES.includes(l.status) && Number.isInteger(l.round) && l.round >= 1 && l.round <= LAST_ROUND)) &&
    (a == null || (Number.isInteger(a) && a >= 2 && a <= LAST_ROUND + 1)) &&
    (s.over == null || ['time', 'destroyed', 'early'].includes(s.over)) &&
    (s.page !== 'gameover' || !!s.over) &&
    (s.page !== 'lander' || !!l)
  );
}

export function valid(s: any): s is GameState {
  if (
    !s ||
    !validTrack(s) ||
    s.version !== 7 ||
    s.sample !== true ||
    !Number.isInteger(s.players) ||
    s.players < 1 ||
    s.players > 5 ||
    !Number.isInteger(s.round) ||
    s.round < 1 ||
    ![
      'gameover',
      'lander',
      'home',
      'setup',
      'history',
      'settings',
      'attack',
      'flow',
      'result',
      'examples',
      'tokenmode',
      'queendraw',
    ].includes(s.page) ||
    !(s.phase === null || (Number.isInteger(s.phase) && s.phase >= 0 && s.phase < 5)) ||
    !Array.isArray(s.bag) ||
    !Array.isArray(s.removed) ||
    !Array.isArray(s.log) ||
    !s.reserve
  )
    return false;
  for (let k in CATALOG) {
    let ids = CATALOG[k as CardKind].map((x) => x.id);
    if (
      !Array.isArray(s.decks?.[k]) ||
      !Array.isArray(s.discards?.[k]) ||
      [...s.decks[k], ...s.discards[k]].some((id) => !ids.includes(id))
    )
      return false;
    let all = [...s.decks[k], ...s.discards[k], ...(k === 'explore' ? s.removed : [])];
    if (all.length !== ids.length || new Set(all).size !== ids.length) return false;
  }
  let all = [
    ...s.bag,
    ...['Adult', 'Drone', 'Larva', 'Queen'].flatMap((k) => (Array.isArray(s.reserve[k]) ? s.reserve[k] : ['invalid'])),
    ...(s.removedTokens || []),
  ];
  return (
    all.length === 40 &&
    new Set(all).size === 40 &&
    all.every((id) => TOKENS[id]) &&
    s.bag.includes('blank-0') &&
    ['Adult', 'Drone', 'Larva', 'Queen'].every(
      (k) => Array.isArray(s.reserve[k]) && s.reserve[k].every((id) => TOKENS[id]?.type === k),
    ) &&
    (s.removedTokens || []).every((id: string) => TOKENS[id]?.type === 'Queen') &&
    (!s.noiseDialog ||
      (Number.isInteger(s.noiseDialog.depth) &&
        s.noiseDialog.depth >= 0 &&
        (s.noiseDialog.depth < s.resolutionStack.length ||
          (s.noiseDialog.depth === s.resolutionStack.length && s.page === 'attack' && !!s.attackSelection)) &&
        [
          'home',
          'setup',
          'history',
          'settings',
          'attack',
          'flow',
          'result',
          'examples',
          'tokenmode',
          'queendraw',
        ].includes(s.noiseDialog.page) &&
        (s.noiseDialog.page !== 'result' || !!s.noiseDialog.result))) &&
    Array.isArray(s.resolutionStack) &&
    s.resolutionStack.every(
      (f: any) =>
        f &&
        [
          'home',
          'setup',
          'history',
          'settings',
          'attack',
          'flow',
          'result',
          'examples',
          'tokenmode',
          'queendraw',
        ].includes(f.page) &&
        (!f.result || (typeof f.result.title === 'string' && typeof f.result.text === 'string')) &&
        (f.page !== 'result' || !!f.result),
    ) &&
    (!s.result || (typeof s.result.title === 'string' && typeof s.result.text === 'string'))
  );
}
