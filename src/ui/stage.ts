import type { GameState } from '../game/types';
import { TOKENS } from '../data/tokens';
import { CATALOG } from '../data/catalog';
import { explorationReadout } from './exploration-readout';
import { drawEvent, eventPicture, eventScene, type EventScene } from './event-scene';
import { escapeHtml } from './html';
import { tokenRadar } from './noise-screens';
import { consoleHTML, contactsFor, radarHTML } from './radar';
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
  /** The motion tracker, with the moment each contact appears. */
  radar?: { picture: string; contacts: number[]; calls: string[] };
  /** The picture for an Event card. Its name follows the report. */
  event?: EventScene;
}

export const CLAWS =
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
    return {
      ...scene(
        'Noise roll',
        [],
        '',
        hazard ? 'Hazard' : 'Corridor ' + shown.value,
        hazard ? 'danger' : '',
        1900 + uneven,
      ),
      radar: {
        picture: radarHTML({ secret: true, ...(hazard ? { alarm: true } : { corridor: shown.value }) }),
        contacts: [],
        calls: ['3', '1', '4', '2', '1', '3', '2', '4'].map((n) => 'Scanning sector ' + n + '…'),
      },
    };
  }
  if (cue === 'token') {
    const type = TOKENS[shown.tokenId!]?.type || shown.title.replace(' token', ''),
      found = contactsFor(shown),
      room = found.where === 'room',
      first = (room ? 1900 : 1300) + uneven,
      times = Array.from({ length: found.count }, (_, i) => first + i * 480);
    return {
      ...scene(
        room ? 'Hazard in your room' : 'Noise in the corridor',
        [],
        '',
        !found.count
          ? 'No contact'
          : found.queen
            ? 'The Queen'
            : room
              ? found.drones
                ? 'Drone'
                : type
              : type === 'Larva'
                ? 'One larva'
                : ['One alien', 'Two aliens', 'Three aliens', 'Four aliens'][found.count - 1],
        found.count ? 'danger' : 'calm',
        found.count ? times.at(-1)! + 650 : 2500 + uneven,
      ),
      radar: {
        picture: tokenRadar(shown, s, true),
        contacts: times,
        calls: room ? ['Scanning room…', 'Movement above…'] : ['Scanning corridor…'],
      },
    };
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
  if (scene.radar)
    return (
      consoleHTML(
        scene.radar.picture,
        '<p class="stage-label">' +
          escapeHtml(scene.label) +
          '</p><p class="stage-text" data-line>' +
          escapeHtml(scene.radar.calls[0]) +
          '</p>',
      ) + '<p class="stage-skip">Tap to skip</p>'
    );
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
  if (scene.radar) {
    const { contacts, calls } = scene.radar,
      found = contacts.filter((at) => progress * scene.wait >= at).length;
    stage.querySelectorAll('[data-contact]').forEach((el, i) => el.classList.toggle('on', i < found));
    set(
      'line',
      found
        ? found + (found === 1 ? ' contact…' : ' contacts…')
        : calls[Math.min(calls.length - 1, Math.floor(progress * calls.length))],
    );
    return;
  }
  set('line', scene.lines[Math.min(scene.lines.length - 1, Math.floor(progress * scene.lines.length))]);
}
