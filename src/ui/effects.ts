import { s } from '../game/state';
import { find } from './html';
import { render } from './render';

export let effects = true;
let revealCue: 'noise' | 'event' | null = null;
let revealTimer: number | undefined;
/** The view whose reveal animation is playing. */
export let revealing: HTMLElement | null = null;

try {
  effects = localStorage.getItem('retaliation-screen-effects') !== 'off';
} catch {}

export function setEffects(on: boolean) {
  effects = on;
  try {
    localStorage.setItem('retaliation-screen-effects', on ? 'on' : 'off');
  } catch {}
  render();
}

export function endReveal() {
  if (!revealing) return;
  clearTimeout(revealTimer);
  revealing.classList.remove('reveal');
  revealing = null;
}

// Plays once for a new Noise roll or Event. Undo, reload and later renders show the final screen.
export function playReveal() {
  const cue = revealCue;
  revealCue = null;
  endReveal();
  if (!cue || !effects || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const view = find(cue === 'noise' ? '#noise-dialog-view' : '#view');
  if (!view.classList) return;
  revealing = view;
  view.classList.add('reveal');
  revealTimer = setTimeout(endReveal, cue === 'noise' ? 900 : 1300);
}

export function renderScreenState() {
  document.body?.classList?.toggle('fx', effects);
  const active = s.autodestruction !== null && !s.over,
    alert = find('#alert'),
    left = s.autodestruction! - s.round;
  document.body?.classList?.toggle('alert', active);
  alert.hidden = !active;
  const text = active ? 'Autodestruction · ' + left + ' round' + (left === 1 ? '' : 's') + ' left' : '';
  if (alert.textContent !== text) alert.textContent = text;
}

export function setRevealCue(next: 'noise' | 'event') {
  revealCue = next;
}
