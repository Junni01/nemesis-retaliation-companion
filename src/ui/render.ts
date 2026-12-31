import type { Result } from '../game/types';
import { normalizeQueenInstructions } from '../game/bag';
import { s, saved, undoStack } from '../game/state';
import { normalizeTrack } from '../game/track';
import { playReveal, renderScreenState } from './effects';
import { find } from './html';
import { homeStatusHTML, inventoryHTML } from './readouts';
import { screenHTML } from './screens';
import { hasTabs, normalizeTab, tabsHTML } from './tabs';

let lastScrollScreen: string | null = null;
let lastScrollResult: Result | null = null;

/** Scroll to the top of a new screen. Returns whether it is one. */
export function resetScreenScroll() {
  const key = JSON.stringify([
    s.page,
    s.page === 'home' && s.tab,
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

export function render() {
  normalizeQueenInstructions(s);
  normalizeTrack(s);
  find('#save').textContent = saved ? '' : 'Not saved';
  find<HTMLButtonElement>('#undo').disabled = !undoStack.length;
  find('#stats').innerHTML = inventoryHTML();
  normalizeTab(s);
  const tabbed = hasTabs(s);
  document.body?.classList?.toggle('tabbed', tabbed);
  find('#status').innerHTML = tabbed ? homeStatusHTML(s) : '';
  find('#tabs').innerHTML = tabbed ? tabsHTML(s) : '';
  const interrupt = !!s.noiseDialog && ['attack', 'result'].includes(s.page);
  const view = find('#view');
  view.innerHTML = screenHTML(s);
  view.classList?.toggle('interrupt', interrupt);
  renderScreenState();
  playReveal(resetScreenScroll());
}
