import { resolveToken } from './bag';
import { draw } from './cards';
import { NOISE_FACES } from './constants';
import { ensureNoiseDialog, explorationContext, suspendResult } from './resolution';
import { mutate, persist, s } from './state';
import { setRevealCue } from '../ui/effects';
import { render } from '../ui/render';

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

export function manualHazard() {
  mutate(() => {
    ensureNoiseDialog();
    suspendResult();
    s.result = {
      kind: 'noise',
      title: 'Hazard result',
      value: 'Hazard',
      physicalDie: true,
      manual: true,
      text: 'Draw an Intruder token and resolve it in your room.',
    };
    s.page = 'result';
  }, 'Resolving manually rolled Hazard');
}

export function openComponent(mode: string) {
  mutate(() => {
    ensureNoiseDialog();
    suspendResult();
    s.result = {
      kind: 'component',
      mode,
      title:
        mode === 'scanner'
          ? 'Noise Scanner'
          : mode === 'technical'
            ? 'Technical Corridor Entrance'
            : 'Items & special effects',
      text: 'Player-triggered component effect',
    };
    s.page = 'result';
  }, 'Opened component effect');
}

export function scannerRoll(value: any) {
  if (s.result?.mode !== 'scanner') return;
  mutate(() => {
    setRevealCue('noise');
    suspendResult();
    const result = NOISE_FACES[Math.floor(Math.random() * 10)],
      matched = result === String(value);
    s.result = {
      kind: 'scanner',
      title: 'Noise Scanner',
      value: result,
      matched,
      text:
        'Chosen corridor Noise value: ' +
        value +
        '.\n' +
        (matched
          ? 'Match. Its Intruder token was drawn automatically for that corridor.'
          : 'No match. No Intruder token is drawn. Hazard is not resolved as a normal Noise roll.'),
    };
    if (matched) resolveToken('Noise marker');
  }, 'Used Noise Scanner');
}

export function technicalAttack() {
  if (s.result?.mode !== 'technical' || s.result.used || !s.decks.attack.length) return;
  mutate(() => {
    s.result!.used = true;
    s.attackSelection = { page: 'result', ownsDialog: false };
    s.page = 'attack';
  }, 'Started Technical Corridor Adult attack');
  draw('attack', 'Adult');
  if (s.result?.kind === 'attack') {
    s.result.followNoise = true;
    persist();
    render();
  }
}
