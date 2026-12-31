import type { CardKind, EndReason, Page, ReserveType, TabName } from './game/types';
import { TOKENS } from './data/tokens';
import {
  cancelAttack,
  chooseAttacker,
  confirmAttackSelection,
  inlineNoiseAttack,
  inlineNoiseToken,
  leaveAttackSelection,
  openAttack,
  typedHazardAttack,
} from './game/attacks';
import { addFromReserve, automaticDevelopment, hazard, manualBagDraw, resolveQueen, token } from './game/bag';
import { applyEventBag, draw, resolveExplorationEntrance } from './game/cards';
import { manualHazard, noise } from './game/noise';
import { finishResult, suspendAttackParent } from './game/resolution';
import { fresh, migrate, valid } from './game/saves';
import { mutate, page, persist, s, setGame, setMessage, undoStack, unreadableSave } from './game/state';
import { advanceRound, endGame, launchLander, moveLander, resolveLander, setAutodestruction } from './game/track';
import { shuffle } from './game/util';
import { endReveal, revealing, setEffects, setSuspense, skipReveal } from './ui/effects';
import { find } from './ui/html';
import { closeAllPanels, closePanel, openPanel } from './ui/panels';
import { render } from './ui/render';

globalThis.addEventListener?.(
  'click',
  (e) => {
    if (!revealing) return;
    // The result is already on screen: only its entrance is left, so the tap counts.
    if (!document.body.classList.contains('staged')) {
      endReveal();
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    skipReveal();
  },
  true,
);

document.addEventListener('click', (e) => {
  let el = (e.target as HTMLElement).closest<HTMLElement>('[data-a]');
  if (!el) return;
  let [a, k, t] = el.dataset.a!.split(':');
  setMessage('');
  if (a !== 'confirm' && a !== 'cancel') closeAllPanels();
  if (a === 'home') leaveAttackSelection();
  // From a tab, an effect interrupts what is unfinished and returns to it afterwards.
  if (s.page === 'home' && ['noise', 'token', 'manualhazard', 'attack', 'selectattacker'].includes(a))
    s.page = s.result ? 'result' : s.phase === null ? 'home' : 'flow';
  if (['home', 'history', 'settings', 'result', 'examples'].includes(a)) page(a as Page);
  else if (a === 'tab') {
    leaveAttackSelection();
    s.tab = k as TabName;
    page(s.result?.tab === k ? 'result' : k === 'round' && s.phase !== null ? 'flow' : 'home');
  } else if (a === 'back')
    page(s.attackSelection ? 'attack' : s.over ? 'gameover' : s.result ? 'result' : s.phase === null ? 'home' : 'flow');
  else if (a === 'undo') {
    if (undoStack.length) {
      setGame(undoStack.pop()!);
      persist();
      render();
    }
  } else if (a === 'effects') setEffects(k === 'on');
  else if (a === 'suspense') setSuspense(k === 'on');
  else if (a === 'inlinehazard') inlineNoiseToken('Hazard');
  else if (a === 'inlineattack') inlineNoiseAttack(k, t === undefined ? -1 : Number(t));
  else if (a === 'typedhazard') typedHazardAttack(k);
  else if (a === 'attack') openAttack();
  else if (a === 'cancelattack') cancelAttack();
  else if (a === 'selectattacker') {
    if (!s.attackSelection) openAttack();
    chooseAttacker(k);
  } else if (a === 'selectinline') chooseAttacker(k, true);
  else if (a === 'confirmattack') confirmAttackSelection();
  else if (a === 'confirminline') {
    if (s.result?.selectInlineAttacker && s.result.inlineAttackType) inlineNoiseAttack(s.result.inlineAttackType);
  } else if (a === 'draw') draw(k as CardKind, t);
  else if (a === 'queenyes') resolveQueen(true);
  else if (a === 'queenno') resolveQueen(false);
  else if (a === 'eventbag') applyEventBag();
  else if (a === 'entrance') resolveExplorationEntrance();
  else if (a === 'hazard') hazard();
  else if (a === 'manualhazard') manualHazard();
  else if (a === 'noise') noise();
  else if (a === 'manualbag') manualBagDraw();
  else if (a === 'token') {
    token();
  } else if (a === 'landermove') moveLander(Number(k));
  else if (a === 'landerpage') page('lander');
  else if (a === 'gameoverpage') page('gameover');
  else if (a === 'lander') resolveLander(k === 'landed');
  else if (a === 'launch') launchLander();
  else if (a === 'autodestruct') setAutodestruction(k === 'on');
  else if (a === 'endgame') mutate(() => endGame(k as EndReason), 'Ended the game');
  else if (a === 'keepplaying')
    mutate(() => {
      s.over = null;
      s.page = 'home';
    }, 'Continued the game');
  else if (a === 'oldsave')
    download(new Blob([unreadableSave() || ''], { type: 'application/json' }), 'retaliation-old-save.json');
  else if (a === 'begin' && s.lander.status === 'arriving' && s.phase === null) page('lander');
  else if (a === 'begin')
    mutate(() => {
      if (s.phase === null) s.phase = 0;
      s.page = 'flow';
      automaticDevelopment();
    }, 'Opened round flow');
  else if (a === 'next') {
    if (s.result) {
      page('result');
      return;
    }
    if (s.phase === 2 && s.eventDrawnRound !== s.round) {
      setMessage('Draw the Event card first.');
      render();
      return;
    }
    mutate(() => {
      if (s.phase === 4) advanceRound();
      else {
        s.phase!++;
        s.page = 'flow';
        automaticDevelopment();
      }
    }, 'Completed round step');
  } else if (a === 'done' && s.result?.pending) {
    return;
  } else if (a === 'done') finishResult();
  else if (a === 'larva') {
    mutate(() => {
      if (s.result || s.noiseDialog) suspendAttackParent();
      s.result = {
        kind: 'larva',
        title: 'Larva attack',
        text: 'No attack card is drawn. Gain 1 Contamination in your discard pile. Place the attacking Larva on your Character board. If a Larva is already there, discard the attacker instead.',
      };
      s.page = 'result';
    }, 'Displayed Larva attack');
  } else if (a === 'shuffle')
    mutate(
      () => {
        const kind = k as CardKind;
        s.decks[kind] = shuffle([...s.decks[kind], ...s.discards[kind]]);
        s.discards[kind] = [];
      },
      'Reshuffled ' + k + ' including current card',
    );
  else if (a === 'add' || a === 'remove') {
    if (
      (a === 'add' && !s.reserve[k as ReserveType].length) ||
      (a === 'remove' && !s.bag.some((id) => TOKENS[id].type === k))
    )
      return;
    mutate(
      () => {
        if (a === 'add') addFromReserve(k as ReserveType, 1);
        else {
          let i = s.bag.findIndex((id) => TOKENS[id].type === k);
          s.reserve[k as ReserveType].push(s.bag.splice(i, 1)[0]);
        }
      },
      a + ' ' + k + ' token',
    );
  } else if (a === 'confirm') openPanel('#new');
  else if (a === 'cancel') closePanel();
  else if (a === 'new') {
    let n = Number(k);
    if (![2, 3, 4, 5].includes(n)) return;
    mutate(() => {
      setGame(fresh(n));
      s.page = 'setup';
    }, 'Started game');
  } else if (a === 'export')
    download(
      new Blob([JSON.stringify({ format: 'retaliation-prototype', state: s }, null, 2)], { type: 'application/json' }),
      'retaliation-game.json',
    );
  else if (a === 'import') find<HTMLInputElement>('#import').click();
  else if (a === 'download')
    download(
      new Blob(['<!doctype html>\n' + document.documentElement.outerHTML], { type: 'text/html' }),
      'retaliation-companion.html',
    );
});

export function download(blob: Blob, name: string) {
  let url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

find('#import').onchange = async (e) => {
  const input = e.target as HTMLInputElement;
  let f = input.files![0];
  if (!f) return;
  try {
    let p = JSON.parse(await f.text());
    p.state = migrate(p.state);
    if (p.format !== 'retaliation-prototype' || !valid(p.state)) throw Error();
    mutate(() => {
      setGame(p.state);
      if (s.page === 'queendraw') s.page = 'home';
    }, 'Imported backup');
    setMessage('Backup imported.');
  } catch {
    setMessage('Could not import this file. Choose a game backup. Your current game has been kept.');
  }
  input.value = '';
  render();
};
