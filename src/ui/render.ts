import type { Result } from '../game/types';
import { CATALOG } from '../data/catalog';
import { normalizeQueenInstructions } from '../game/bag';
import { LAST_ROUND } from '../game/constants';
import { s, saved, undoStack } from '../game/state';
import { normalizeTrack } from '../game/track';
import { playReveal, renderScreenState } from './effects';
import { button, find } from './html';
import { inventoryHTML } from './readouts';
import { screenHTML } from './screens';

let lastScrollScreen: string | null = null;
let lastScrollResult: Result | null = null;

/** Scroll to the top of a new screen. Returns whether it is one. */
export function resetScreenScroll() {
  const key = JSON.stringify([
    s.page,
    s.phase,
    s.round,
    !!s.noiseDialog,
    s.resolutionStack.length,
    s.result?.pending,
    s.result?.queenActivated,
    s.result?.entranceResolved,
  ]);
  if (key === lastScrollScreen && s.result === lastScrollResult) return false;
  lastScrollScreen = key;
  lastScrollResult = s.result;
  if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
  globalThis.scrollTo?.({ top: 0, left: 0, behavior: 'instant' });
  return true;
}

/** Names the effect being resolved, and rolls Noise for another Character without leaving it. */
function interruptBarHTML() {
  const kind = s.result?.kind || '';
  const context = ['component', 'scanner'].includes(kind)
    ? 'Component effect'
    : s.page === 'attack' || ['attack', 'larva'].includes(kind)
      ? 'Intruder attack'
      : s.noiseDialog?.origin === 'attack'
        ? 'Attack resolution'
        : 'Noise resolution';
  return (
    '<div class="interrupt-bar"><span class="micro">' + context + '</span>' + button('Roll noise', 'noise') + '</div>'
  );
}

export function render() {
  normalizeQueenInstructions(s);
  normalizeTrack(s);
  find('#round').textContent = s.round + ' / ' + LAST_ROUND;
  find('#queen').textContent = s.decks.queen.length ? s.decks.queen.length + ' / ' + CATALOG.queen.length : 'Dead';
  find('#save').textContent = saved ? '' : 'Not saved';
  find<HTMLButtonElement>('#undo').disabled = !undoStack.length;
  find('#stats').innerHTML = inventoryHTML();
  const interrupt = !!s.noiseDialog && ['attack', 'result'].includes(s.page);
  const view = find('#view');
  view.innerHTML = (interrupt ? interruptBarHTML() : '') + screenHTML(s);
  view.classList?.toggle('interrupt', interrupt);
  renderScreenState();
  playReveal(resetScreenScroll());
}
