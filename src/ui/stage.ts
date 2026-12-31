import type { GameState } from '../game/types';
import { TOKENS } from '../data/tokens';
import { CATALOG } from '../data/catalog';
import { explorationReadout } from './exploration-readout';
import { drawEvent, eventPicture, eventScene, type EventScene } from './event-scene';
import { escapeHtml } from './html';
import { drawNest, nestFor, nestHTML, type Nest } from './nest';
import type { TypedLine } from './typing';

/** What just happened, for the build-up before its result is shown. */
export type Cue = 'noise' | 'token' | 'development' | 'explore' | 'attack' | 'event' | 'queen' | 'alarm' | 'round';

export interface Scene {
  label: string;
  /** Shown one after another while waiting. */
  lines: string[];
  visual: string;
  answer: string;
  tone: 'danger' | 'calm' | '';
  /** Milliseconds before the answer, and how long the answer stays. */
  wait: number;
  hold: number;
  /** A report typed line by line, used in place of the picture and the answer. */
  readout?: TypedLine[];
  /** The eggs shown above the report during bag development. */
  nest?: Nest;
  /** The picture for an Event card. Its name follows the report. */
  event?: EventScene;
}

const RADAR =
  '<svg class="stage-radar" viewBox="0 0 200 108"><g class="tracker-grid"><path d="M8 102a92 92 0 0 1 184 0Z"/><path d="M39 102a61 61 0 0 1 122 0M69 102a31 31 0 0 1 62 0M100 102V10M100 102 35 37M100 102l65-65"/></g><path class="stage-ping" d="M8 102a92 92 0 0 1 184 0"/><path class="stage-ping late" d="M8 102a92 92 0 0 1 184 0"/>';
const DIE = RADAR + '<text class="stage-die" x="100" y="78" text-anchor="middle" data-die>?</text></svg>';
const CONTACT =
  RADAR + '<circle class="stage-blip" cx="100" cy="20" r="6"/></svg><p class="stage-range" data-range></p>';
const CLAWS =
  '<svg class="stage-claws" viewBox="0 0 200 108"><path d="M52 8c2 38 10 66 28 92"/><path d="M88 4c2 40 10 70 26 98"/><path d="M124 6c2 36 9 64 24 90"/></svg>';
const PULSE =
  '<svg class="stage-pulse" viewBox="0 0 300 60" preserveAspectRatio="none"><path d="M0 30h40l6-8 6 8h8l5 6 7-34 8 46 6-18h44l6-8 6 8h8l5 6 7-34 8 46 6-18h70"/></svg>';

/** The build-up to show, or null when there is nothing to reveal. */
export function sceneFor(cue: Cue, s: GameState): Scene | null {
  const r = s.result;
  // Uneven waits, so the timing never gives the result away.
  const uneven = Date.now() % 800;
  const scene = (
    label: string,
    lines: string[],
    visual: string,
    answer: string,
    tone: Scene['tone'],
    wait: number,
  ) => ({
    label,
    lines,
    visual,
    answer,
    tone,
    wait,
    hold: 950,
  });
  if (cue === 'round') {
    if (s.over)
      return scene(
        'Round ' + s.round,
        ['Stand by…'],
        '',
        s.over === 'destroyed' ? 'Facility destroyed' : 'Time is up',
        'danger',
        1500,
      );
    return {
      ...scene('Next round', [s.page === 'lander' ? 'Something is approaching…' : 'Stand by…'], '', '', '', 700),
      answer: s.page === 'lander' ? 'Lander arriving' : 'Round ' + s.round,
      hold: 700,
    };
  }
  if (cue === 'alarm') {
    if (s.autodestruction === null) return null;
    const left = s.autodestruction - s.round;
    return scene(
      'Autodestruction',
      ['Arming…'],
      '',
      left + ' round' + (left === 1 ? '' : 's') + ' left',
      'danger',
      1400,
    );
  }
  // A reveal inside another instruction is its newest step.
  const step = r?.inlineNoise && cue !== 'noise' ? r.flowSteps.at(-1) : r;
  const shown = step?.inlineAttack || step;
  if (!shown) return null;
  if (cue === 'noise') {
    const hazard = shown.value === 'Hazard';
    return scene(
      'Noise roll',
      ['Listening…', 'Something moved…'],
      DIE,
      hazard ? 'Hazard' : 'Noise ' + shown.value,
      hazard ? 'danger' : '',
      1700 + uneven,
    );
  }
  if (cue === 'token') {
    const type = TOKENS[shown.tokenId!]?.type || shown.title.replace(' token', '');
    const place: Record<string, string> = {
      'Noise marker': 'Noise in the corridor',
      Hazard: 'Hazard in your room',
    };
    return scene(
      place[shown.type!] || 'Intruder bag',
      ['Signal detected…', 'Getting closer…', 'Identifying…'],
      CONTACT,
      type,
      type === 'Blank' ? 'calm' : type === 'Queen' ? 'danger' : '',
      2100 + uneven,
    );
  }
  if (cue === 'development') {
    const nest = nestFor(shown, s);
    return { ...scene('Bag development', [], '', '', '', nest.lines.at(-1)!.end), readout: nest.lines, nest };
  }
  if (cue === 'explore') {
    const card = CATALOG.explore.find((c) => c.id === shown.cardId);
    if (!card) return null;
    const readout = explorationReadout(card);
    return { ...scene('Exploration', [], '', '', '', readout.at(-1)!.end), readout };
  }
  if (cue === 'attack')
    return scene(
      (shown.type || 'Larva') + ' attack',
      ['It sees you…', 'It attacks…'],
      CLAWS,
      shown.kind === 'larva' ? 'No card' : shown.title,
      shown.title === 'Miss' ? 'calm' : 'danger',
      1700 + uneven,
    );
  if (cue === 'event') {
    const event = eventScene(shown.title, !!s.decks.queen.length);
    return { ...scene('Incoming event', [], '', shown.title, '', event.titleAt), readout: event.lines, event };
  }
  const left = s.decks.queen.length;
  return scene(
    'Queen health',
    ['Direct hit…', 'Reading vitals…', 'Is she down?'],
    PULSE,
    left ? 'Still alive · ' + left + ' left' : 'Queen dead',
    left ? 'danger' : 'calm',
    2300,
  );
}

export function sceneHTML(scene: Scene) {
  if (scene.readout) {
    const { event } = scene;
    // Fire burns behind the report; every other picture is part of it.
    const behind = event && ['fire', 'blast'].includes(event.picture);
    return (
      (event ? '<div class="event-stage ' + event.picture + '" style="--length:' + event.titleAt + 'ms">' : '') +
      (behind ? eventPicture(event) : '') +
      '<div class="stage-terminal"><p class="stage-label">' +
      escapeHtml(scene.label) +
      (scene.nest ? '<span data-count></span>' : '') +
      '</p>' +
      (scene.nest ? nestHTML(scene.nest) + '<p class="nest-found" data-found></p>' : '') +
      (event && !behind ? eventPicture(event) : '') +
      '<ol class="stage-readout">' +
      scene.readout.map((line) => '<li class="' + line.tone + '"><span data-row></span></li>').join('') +
      '</ol>' +
      (event ? '<p class="event-title ' + event.tone + '" data-title></p></div>' : '') +
      '</div><p class="stage-skip">Tap to skip</p>'
    );
  }
  return (
    '<p class="stage-label">' +
    escapeHtml(scene.label) +
    '</p><div class="stage-visual">' +
    scene.visual +
    '</div><p class="stage-text" data-line>' +
    escapeHtml(scene.lines[0]) +
    '</p><p class="stage-skip">Tap to skip</p>'
  );
}

/** Types the report up to this moment. Without movement, whole lines appear instead of letters. */
function drawReadout(stage: HTMLElement, readout: TypedLine[], time: number, still: boolean) {
  const current = readout.findLastIndex((line) => time >= line.from);
  stage.querySelectorAll<HTMLElement>('[data-row]').forEach((row, i) => {
    const { text, from, start, end } = readout[i];
    const letters = time < start ? 0 : still ? text.length : Math.ceil(((time - start) / (end - start)) * text.length);
    const typed = text.slice(0, letters);
    if (row.textContent !== typed) row.textContent = typed;
    const line = row.parentElement!.classList;
    line.toggle('reached', time >= from);
    line.toggle('current', i === current);
    line.toggle('typing', time >= start && time < end);
  });
}

/** The parts that change while waiting. `progress` runs from 0 to 1. */
export function drawTick(stage: HTMLElement, scene: Scene, progress: number, still: boolean) {
  if (scene.readout) {
    const time = progress * scene.wait;
    drawReadout(stage, scene.readout, time, still);
    if (scene.nest) drawNest(stage, scene.nest, time, still);
    if (scene.event) drawEvent(stage, scene.event, scene.answer, time, still);
    return;
  }
  const set = (name: string, text: string) => {
    const el = stage.querySelector('[data-' + name + ']');
    if (el && el.textContent !== text) el.textContent = text;
  };
  set('line', scene.lines[Math.min(scene.lines.length - 1, Math.floor(progress * scene.lines.length))]);
  // It rushes in, stops, then closes the last metres.
  const near = progress < 0.45 ? progress * 1.4 : progress < 0.7 ? 0.63 : 0.63 + (progress - 0.7) * 1.1;
  set('range', (24 * (1 - near)).toFixed(1) + ' m');
  if (still) return;
  const tick = Math.floor(progress * 26);
  set('die', ['3', '1', '!', '4', '2'][tick % 5]);
}
