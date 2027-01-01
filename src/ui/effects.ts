import type { GameState, Page, Result } from '../game/types';
import { s } from '../game/state';
import { find } from './html';
import { render } from './render';
import { drawTick, sceneFor, sceneHTML, type Cue, type Scene } from './stage';

export let effects = true;
/** Whether results are held back for a moment before they are shown. */
export let suspense = true;
let revealCue: Cue | null = null;
let timers: (number | undefined)[] = [];
let ticker: number | undefined;
let startedAt = 0;
/** The result being revealed. The game has already moved on: this is only how it is shown. */
export let revealing: { state: GameState; result: Result | null; page: Page } | null = null;

try {
  effects = localStorage.getItem('retaliation-screen-effects') !== 'off';
  suspense = localStorage.getItem('retaliation-suspense') !== 'off';
} catch {}

export function setEffects(on: boolean) {
  effects = on;
  try {
    localStorage.setItem('retaliation-screen-effects', on ? 'on' : 'off');
  } catch {}
  render();
}

export function setSuspense(on: boolean) {
  suspense = on;
  try {
    localStorage.setItem('retaliation-suspense', on ? 'on' : 'off');
  } catch {}
  render();
}

export function setRevealCue(next: Cue) {
  revealCue = next;
}

export const still = () => !effects || !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function leaveStage() {
  clearInterval(ticker);
  document.body.classList.remove('staged');
  find('#stage').innerHTML = '';
}

export function endReveal() {
  if (!revealing) return;
  timers.forEach((timer) => clearTimeout(timer));
  timers = [];
  leaveStage();
  find('#view').classList.remove('reveal');
  revealing = null;
}

/** Skip on a tap, but not on the second half of a double tap. */
export function skipReveal() {
  if (Date.now() - startedAt > 300) endReveal();
}

function replay(view: HTMLElement, name: string) {
  view.classList.remove(name);
  void view.offsetWidth;
  view.classList.add(name);
}

function showResult() {
  leaveStage();
  if (still()) {
    endReveal();
    return;
  }
  replay(find('#view'), 'reveal');
  timers = [setTimeout(endReveal, 1500)];
}

function playScene(scene: Scene) {
  const stage = find('#stage');
  stage.className = 'stage';
  stage.innerHTML = sceneHTML(scene);
  document.body.classList.add('staged');
  const tick = () => drawTick(stage, scene, Math.min(1, (Date.now() - startedAt) / scene.wait), still());
  tick();
  ticker = setInterval(tick, scene.readout ? 30 : 80);
  if (scene.readout) {
    // The finished report stays for a moment, with the cursor blinking after its last line.
    timers = [setTimeout(showResult, scene.wait + scene.hold)];
    return;
  }
  timers = [
    // Everything stops for a beat just before the answer.
    setTimeout(() => {
      clearInterval(ticker);
      stage.classList.add('stage-hush');
    }, scene.wait),
    setTimeout(() => {
      stage.className = 'stage stage-answered ' + scene.tone;
      const line = stage.querySelector('[data-line]')!;
      line.className = 'stage-answer';
      line.textContent = scene.answer;
    }, scene.wait + 450),
    setTimeout(showResult, scene.wait + 450 + scene.hold),
  ];
}

// Plays once for a new roll, draw or alarm. Undo, reload and later renders show the final screen.
export function playReveal(newScreen: boolean) {
  const cue = revealCue;
  revealCue = null;
  const view = find('#view');
  if (!view.classList) return;
  if (!cue && revealing && revealing.state === s && revealing.result === s.result && revealing.page === s.page) return;
  endReveal();
  const scene = cue && sceneFor(cue, s);
  if (scene && (suspense || !still())) {
    startedAt = Date.now();
    revealing = { state: s, result: s.result, page: s.page };
    if (suspense) playScene(scene);
    else showResult();
  } else if (newScreen && !still()) replay(view, 'enter');
}

export function renderScreenState() {
  document.body?.classList?.toggle('fx', effects);
  const active = s.autodestruction !== null && !s.over,
    alert = find('#alert'),
    left = s.autodestruction! - s.round;
  document.body?.classList?.toggle('alert', active);
  alert.hidden = !active;
  const text = active ? 'Autodestruction · ' + left + ' cycle' + (left === 1 ? '' : 's') + ' left' : '';
  if (alert.textContent !== text) alert.textContent = text;
}
