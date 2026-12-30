import type { Result } from '../game/types';
import { CATALOG } from '../data/catalog';
import { normalizeQueenInstructions } from '../game/bag';
import { LAST_ROUND } from '../game/constants';
import { persist, s, saved, undoStack } from '../game/state';
import { normalizeTrack } from '../game/track';
import { playReveal, renderScreenState } from './effects';
import { find } from './html';
import { inventoryHTML } from './readouts';
import { screenHTML } from './screens';

let lastScrollScreen: string | null = null;
let lastScrollResult: Result | null = null;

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
  if (key === lastScrollScreen && s.result === lastScrollResult) return;
  lastScrollScreen = key;
  lastScrollResult = s.result;
  const dialog = find<HTMLDialogElement>('#noise-dialog');
  if (s.noiseDialog) {
    dialog.scrollTop = 0;
    find('#noise-dialog-view').scrollTop = 0;
  } else {
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
    globalThis.scrollTo?.({ top: 0, left: 0, behavior: 'instant' });
  }
}

export function refreshResolutionDialog(dialog: HTMLDialogElement) {
  const scroll = dialog.scrollTop;
  // Re-establish the top layer after replacing controls, including restored Safari pages.
  if (dialog.open) dialog.close();
  dialog.showModal();
  dialog.focus?.({ preventScroll: true });
  dialog.scrollTop = scroll;
}

export function closeResolutionDialog() {
  const dialog = find<HTMLDialogElement>('#noise-dialog');
  if (dialog.open) dialog.close();
  // Only dismiss the presentation. Keep the drawn result and all return frames.
  delete s.noiseDialog;
  persist();
  render();
}

export function render() {
  normalizeQueenInstructions(s);
  normalizeTrack(s);
  find('#round').textContent = s.round + ' / ' + LAST_ROUND;
  find('#queen').textContent = s.decks.queen.length ? s.decks.queen.length + ' / ' + CATALOG.queen.length : 'Dead';
  find('#save').textContent = saved ? '' : 'Not saved';
  find<HTMLButtonElement>('#undo').disabled = !undoStack.length;
  find('#stats').innerHTML = inventoryHTML();
  find('#menu-session').hidden = !!s.noiseDialog;
  const dialog = find<HTMLDialogElement>('#noise-dialog');
  find('#dialog-context').textContent = ['component', 'scanner'].includes(s.result?.kind!)
    ? 'Component effect'
    : s.page === 'attack' || ['attack', 'larva'].includes(s.result?.kind!)
      ? 'Intruder attack'
      : s.noiseDialog?.origin === 'attack'
        ? 'Attack resolution'
        : 'Noise resolution';
  if (s.noiseDialog) {
    const base = s.noiseDialog;
    find('#view').innerHTML = screenHTML({
      ...s,
      page: base.page,
      result: base.result,
      resolutionStack: s.resolutionStack.slice(0, base.depth),
    });
    find('#noise-dialog-view').innerHTML = screenHTML(s);
    refreshResolutionDialog(dialog);
  } else {
    if (dialog.open) dialog.close();
    find('#noise-dialog-view').innerHTML = '';
    find('#view').innerHTML = screenHTML(s);
  }
  renderScreenState();
  resetScreenScroll();
  playReveal();
}
