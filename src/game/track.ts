import type { GameState, EndReason } from './types';
import { LANDER_ROUND, LAST_ROUND } from './constants';
import { mutate, s } from './state';
import { setRevealCue } from '../ui/effects';

// Lander and Autodestruction tokens on the Round track. Rulebook pp. 15, 37-39.
export function normalizeTrack(state: GameState) {
  if (!state.lander) state.lander = { status: state.round >= LANDER_ROUND ? 'arriving' : 'track', round: LANDER_ROUND };
  if (state.autodestruction === undefined) state.autodestruction = null;
  if (state.over === undefined) state.over = null;
}

export function endGame(reason: EndReason) {
  s.over = reason;
  s.page = 'gameover';
}

export function advanceRound() {
  setRevealCue('round');
  if (s.round >= LAST_ROUND) {
    endGame('time');
    return;
  }
  s.round++;
  s.phase = null;
  s.page = 'home';
  if (s.autodestruction === s.round) {
    endGame('destroyed');
    return;
  }
  if (s.lander.status === 'track' && s.lander.round === s.round) {
    s.lander.status = 'arriving';
    s.page = 'lander';
  }
}

export function moveLander(delta: number) {
  const round = s.lander.round + delta;
  if (s.lander.status !== 'track' || round < s.round || round > LAST_ROUND) return;
  mutate(() => {
    s.lander.round = round;
    if (round === s.round) {
      s.lander.status = 'arriving';
      s.page = 'lander';
    }
  }, 'Moved the Lander to Round ' + round);
}

export function resolveLander(landed: boolean) {
  if (s.lander.status !== 'arriving') return;
  mutate(
    () => {
      s.lander.status = landed ? 'landed' : 'destroyed';
      s.page = 'home';
    },
    landed ? 'The Lander landed' : 'The Lander was destroyed',
  );
}

export function launchLander() {
  if (s.lander.status !== 'landed' || s.phase !== 2 || s.eventDrawnRound === s.round) return;
  mutate(() => {
    s.lander.status = 'launched';
  }, 'Launched the Lander');
}

export function setAutodestruction(on: boolean) {
  if (on === (s.autodestruction !== null)) return;
  mutate(
    () => {
      if (on) setRevealCue('alarm');
      s.autodestruction = on ? Math.min(s.round + 5, LAST_ROUND + 1) : null;
    },
    on ? 'Activated Autodestruction' : 'Turned off Autodestruction',
  );
}
