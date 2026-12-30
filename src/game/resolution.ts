import { rollNoise } from './noise';
import { mutate, s } from './state';
import { copy } from './util';

export function suspendResult() {
  s.resolutionStack.push({
    result: s.result ? copy(s.result) : null,
    page: s.page,
    attackSelection: s.attackSelection ? copy(s.attackSelection) : null,
  });
  s.result = null;
  delete s.attackSelection;
}

/** Close the current result and go back to what it interrupted. */
export function restoreParent() {
  const frame = s.resolutionStack.pop();
  s.result = frame?.result || null;
  if (frame?.attackSelection) s.attackSelection = frame.attackSelection;
  else delete s.attackSelection;
  s.page = frame?.page || (s.phase === null ? 'home' : 'flow');
}

export function finishResult() {
  if (s.result?.pending) return;
  mutate(() => {
    const followNoise = s.result?.followNoise;
    restoreParent();
    if (s.noiseDialog && s.resolutionStack.length === s.noiseDialog.depth && !s.attackSelection) {
      s.page = s.noiseDialog.page;
      delete s.noiseDialog;
    }
    if (followNoise) rollNoise();
  }, 'Resolved instruction and returned');
}

export function suspendAttackParent() {
  const selection = s.attackSelection;
  s.resolutionStack.push({
    result: s.result ? copy(s.result) : null,
    page: selection?.page || (s.result ? 'result' : s.phase === null ? 'home' : 'flow'),
  });
  s.result = null;
  delete s.attackSelection;
}

export function ensureNoiseDialog() {
  if (!s.noiseDialog)
    s.noiseDialog = { page: s.page, result: s.result ? copy(s.result) : null, depth: s.resolutionStack.length };
}

export function explorationContext() {
  if (s.result?.kind === 'explore') return s.result;
  for (let i = s.resolutionStack.length - 1; i >= 0; i--)
    if (s.resolutionStack[i].result?.kind === 'explore') return s.resolutionStack[i].result;
  return null;
}
