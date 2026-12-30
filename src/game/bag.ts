import type { DrawMode, GameState, ReserveType, Result } from './types';
import { TOKENS, takeRandomTokens } from '../data/tokens';
import { inlineNoiseToken } from './attacks';
import { ensureNoiseDialog, explorationContext, restoreParent, suspendResult } from './resolution';
import { mutate, s, setMessage } from './state';
import { setRevealCue } from '../ui/effects';
import { render } from '../ui/render';

// Bag and reserve draws select randomly from the entire eligible pool, without replacement.
export function addFromReserve(type: ReserveType, count: number) {
  let moved = takeRandomTokens(s.reserve[type], count);
  s.bag.push(...moved);
  return (
    'Added ' +
    moved.length +
    ' ' +
    type +
    ' token(s) to the bag.' +
    (moved.length < count ? ' Reserve exhausted: ' + (count - moved.length) + ' could not be added.' : '')
  );
}

export function resolveToken(mode: DrawMode) {
  if (!s.bag.length) throw Error('No tokens in bag');
  setRevealCue(mode === 'Bag development' ? 'development' : 'token');
  suspendResult();
  let i = Math.floor(Math.random() * s.bag.length),
    id = s.bag.splice(i, 1)[0],
    drawn = TOKENS[id],
    type = drawn.type,
    alive = s.decks.queen.length > 0,
    development = mode === 'Bag development',
    text = '',
    pending: DrawMode | null = null,
    added: Result['added'];
  const grow = (kind: ReserveType) => {
    const before = s.bag.length,
      message = addFromReserve(kind, 2);
    added = { type: kind, count: s.bag.length - before };
    return message;
  };
  if (type === 'Blank') {
    s.bag.push(id);
    text = grow('Adult') + ' Blank returned to the bag.';
  } else {
    if (type === 'Queen' && !alive) {
      s.removedTokens.push(id);
      text = development ? grow('Drone') : 'Place 1 Drone in the ' + (mode === 'Hazard' ? 'room' : 'corridor') + '.';
      text += ' Remove this Queen token from the game; it does not return to the reserve.';
    } else {
      s.reserve[type].push(id);
      if (type === 'Queen') {
        pending = mode;
        text =
          'Can the Queen activate? Players check the board. Activate her if possible; otherwise ' +
          (development
            ? 'add 2 Larva tokens to the bag.'
            : 'place her in the ' + (mode === 'Hazard' ? 'room' : 'corridor') + '.');
      } else if (development) text = type === 'Larva' ? grow('Drone') : grow(alive ? 'Queen' : 'Larva');
      else if (mode === 'Hazard') text = 'Place 1 ' + type + ' in the room.';
      else if (type === 'Larva') text = 'Place 1 Larva in the corridor.';
      else {
        let parts = drawn.back.split('+').map(Number);
        text =
          'Place ' +
          parts[0] +
          ' Adult(s)' +
          (parts[1] ? ' and ' + parts[1] + ' Drone(s)' : '') +
          ' in the corridor. Token back: ' +
          drawn.back +
          '.';
      }
      if (!pending) text += ' Token returned to its reserve pile.';
    }
  }

  s.result = {
    kind: 'token',
    title: type + ' token',
    type: mode,
    text,
    pending,
    tokenId: id,
    back: drawn.back,
    added,
    manual: true,
    source: 'Provided Intruder board · Queen ' + (alive ? 'alive' : 'dead'),
  };
  s.page = 'result';
}

export function manualBagDraw() {
  mutate(() => {
    setRevealCue('token');
    suspendResult();
    const id = s.bag.splice(Math.floor(Math.random() * s.bag.length), 1)[0],
      t = TOKENS[id];
    if (t.type === 'Blank') s.bag.push(id);
    else s.reserve[t.type].push(id);
    s.result = {
      kind: 'manualtoken',
      title: t.type + ' token',
      text:
        ('Adult Drone'.includes(t.type) ? 'Token back: ' + t.back + '.\n' : '') +
        'Resolve the intended effect on the table. No placement or bag-development effect has been applied.',
    };
    s.page = 'result';
  }, 'Drew token manually');
}

export function token() {
  if (s.result?.inlineNoise) {
    inlineNoiseToken('Noise marker');
    return;
  }
  mutate(() => resolveToken('Noise marker'), 'Drew corridor Intruder token');
}

export function hazard() {
  if (explorationContext()?.ignoreHazard) {
    setMessage('Hazard ignored by Perimeter Security Device during this exploration.');
    render();
    return;
  }
  mutate(() => {
    if (s.result?.kind === 'noise' && s.result.value === 'Hazard') {
      // The token takes the place of the roll, so finishing it returns to whatever came before the roll.
      restoreParent();
    }
    ensureNoiseDialog();
    resolveToken('Hazard');
  }, 'Resolved Hazard token');
}

export function automaticDevelopment() {
  if (s.phase !== 3 || s.bagDevelopmentRound === s.round) return;
  s.bagDevelopmentRound = s.round;
  resolveToken('Bag development');
}

export function resolveQueen(possible: boolean) {
  let r = s.result;
  if (!r?.pending || r.pending === 'back') return;
  mutate(() => {
    let mode = r.pending;
    r.queenActivated = possible;
    r.text = possible
      ? 'Activate the Queen: attack a Character in her room if possible; otherwise move once toward the closest Character. Players resolve targeting on the board.'
      : mode === 'Bag development'
        ? addFromReserve('Larva', 2)
        : 'Place the Queen in the ' + (mode === 'Hazard' ? 'room' : 'corridor') + '.';
    r.text += ' Queen token returned to its reserve pile.';
    r.pending = null;
  }, 'Resolved Queen activation branch');
}

export function normalizeQueenInstructions(state: GameState) {
  for (const r of [state.result, ...state.resolutionStack.map((f) => f.result), state.noiseDialog?.result])
    if (r?.kind === 'token' && r.pending && r.pending !== 'Bag development') {
      r.queenInstruction = true;
      r.pending = null;
    }
}
