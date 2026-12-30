import type { GameState, Page } from './types';
import { KEY, UNREADABLE_KEY } from './constants';
import { fresh, migrate, upgradeResolution, valid } from './saves';
import { copy } from './util';
import { render } from '../ui/render';

/** The game in play. */
export let s: GameState = fresh();
export let undoStack: GameState[] = [];
/** Whether the last save succeeded. */
export let saved = true;
/** Notice shown above the next screen. */
export let message = '';
/** A saved game that could not be loaded. */
export let unreadable: string | null = null;

try {
  let raw = localStorage.getItem(KEY);
  if (!raw) s.unstarted = true;
  if (raw) {
    unreadable = raw;
    let data = JSON.parse(raw);
    if (data.state?.version === 6) {
      data.state = upgradeResolution(data.state);
      data.undo = (data.undo || []).map(upgradeResolution);
    } else if (data.state?.version < 6) {
      data.state = migrate(data.state);
      data.undo = [];
      message = 'Game updated. Your progress has been kept.';
    }
    if (!valid(data.state)) throw Error();
    s = data.state;
    undoStack = (data.undo || []).filter(valid).slice(-30);
    unreadable = null;
  }
} catch {
  saved = false;
  s.unstarted = true;
  message =
    'Could not load the saved game. It has been kept: download it here or from Settings. Import a backup or start a new game to continue.';
  if (unreadable)
    try {
      localStorage.setItem(UNREADABLE_KEY, unreadable);
    } catch {}
}

export function unreadableSave() {
  try {
    return localStorage.getItem(UNREADABLE_KEY) || unreadable;
  } catch {
    return unreadable;
  }
}

export function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ state: s, undo: undoStack }));
    saved = true;
  } catch {
    saved = false;
    message = 'Autosave unavailable. Export a backup before closing.';
  }
}

export function mutate(fn: () => void, label: string) {
  undoStack.push(copy(s));
  undoStack = undoStack.slice(-30);
  fn();
  s.log.unshift({ text: label, time: new Date().toISOString() });
  persist();
  render();
}

export function page(p: Page) {
  s.page = p;
  persist();
  render();
}

// Imported variables are read-only elsewhere, so other modules replace them through these.
export function setGame(next: GameState) {
  s = next;
}
export function setUndoStack(next: GameState[]) {
  undoStack = next;
}
export function setMessage(next: string) {
  message = next;
}
