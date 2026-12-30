import { resolveToken } from './bag';
import { NOISE_FACES } from './constants';
import { ensureNoiseDialog, explorationContext, suspendResult } from './resolution';
import { mutate, s } from './state';
import { setRevealCue } from '../ui/effects';

export function rollNoise() {
  setRevealCue('noise');
  const ignoreHazard = explorationContext()?.ignoreHazard;
  ensureNoiseDialog();
  suspendResult();
  let value = NOISE_FACES[Math.floor(Math.random() * NOISE_FACES.length)];
  s.result = {
    kind: 'noise',
    title: 'Noise roll',
    value,
    ignoreHazard,
    manual: true,
    source: 'Provided noise d10 · 10 faces',
    text:
      value === 'Hazard'
        ? ignoreHazard
          ? 'Hazard ignored by Perimeter Security Device. No token was drawn.'
          : 'Hazard rolled. Draw an Intruder token to resolve it.'
        : 'Resolve Noise in adjacent corridors numbered ' + value + '. If no corridor matches, nothing happens.',
  };
  s.page = 'result';
}

export function noise() {
  mutate(rollNoise, 'Rolled noise d10');
}

/** A Hazard rolled on the physical die: its token is drawn at once. */
export function manualHazard() {
  mutate(() => {
    ensureNoiseDialog();
    resolveToken('Hazard');
  }, 'Resolved Hazard token');
}
