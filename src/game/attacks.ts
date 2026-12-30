import type { DrawMode, Result } from './types';
import { CATALOG } from '../data/catalog';
import { resolveToken } from './bag';
import { draw } from './cards';
import { suspendAttackParent } from './resolution';
import { mutate, s, setMessage } from './state';
import { copy, shuffle } from './util';
import { setRevealCue } from '../ui/effects';
import { render } from '../ui/render';

export function chooseAttacker(type: string, inline = false) {
  if (!['Adult', 'Drone', 'Queen', 'Larva'].includes(type)) return;
  mutate(
    () => {
      if (inline && s.result?.inlineNoise) s.result.inlineAttackType = type;
      else if (s.attackSelection) s.attackSelection.type = type;
    },
    'Selected ' + type + ' attacker',
  );
}

export function confirmAttackSelection() {
  const type = s.attackSelection?.type;
  if (!type) return;
  if (type === 'Larva') resolveLarvaAttack();
  else draw('attack', type);
}

export function resolveLarvaAttack() {
  mutate(() => {
    setRevealCue('attack');
    if (s.result || s.noiseDialog) suspendAttackParent();
    s.result = {
      kind: 'larva',
      title: 'Larva attack',
      text: 'No Attack card is drawn. Gain 1 Contamination in your discard pile. Place the attacking Larva on your Character board. If a Larva is already there, discard the attacker instead.',
    };
    s.page = 'result';
  }, 'Displayed Larva attack');
}

export function openAttack() {
  if (s.result?.inlineNoise) {
    mutate(() => {
      s.result!.selectInlineAttacker = true;
    }, 'Choose attacking Intruder');
    return;
  }
  if (s.page === 'attack') return;
  mutate(() => {
    const ownsDialog = !s.noiseDialog;
    s.attackSelection = { page: s.page, ownsDialog };
    if (ownsDialog)
      s.noiseDialog = {
        page: s.page,
        result: s.result ? copy(s.result) : null,
        depth: s.resolutionStack.length,
        origin: 'attack',
      };
    s.page = 'attack';
  }, 'Opened Intruder attack');
}

export function cancelAttack() {
  if (!s.attackSelection) return;
  mutate(() => {
    let selection = s.attackSelection!;
    s.page = selection.page;
    if (selection.ownsDialog) delete s.noiseDialog;
    delete s.attackSelection;
  }, 'Cancelled attack before drawing');
}

/** Going home drops an attack that has no card yet. */
export function leaveAttackSelection() {
  if (!s.attackSelection) return;
  if (s.attackSelection.ownsDialog) delete s.noiseDialog;
  delete s.attackSelection;
}

export function typedHazardAttack(type: string) {
  if (!['Adult', 'Drone', 'Queen'].includes(type) || !s.decks.attack.length) return;
  openAttack();
  draw('attack', type);
}

export function inlineNoiseToken(mode: DrawMode) {
  const root = s.result;
  if (!root?.inlineNoise || (mode === 'Hazard' && root.flowSteps.some((x: Result) => x.type === 'Hazard'))) return;
  mutate(
    () => {
      resolveToken(mode);
      const tokenResult = s.result!;
      s.resolutionStack.pop();
      s.result = root;
      s.page = 'result';
      if (tokenResult.pending && tokenResult.pending !== 'Bag development') {
        tokenResult.pending = null;
        tokenResult.queenInstruction = true;
      }
      root.flowSteps.push(tokenResult);
    },
    'Drew ' + mode + ' token',
  );
}

export function inlineNoiseAttack(type: string, index = -1) {
  const root = s.result;
  if (!root?.inlineNoise || !['Adult', 'Drone', 'Queen', 'Larva'].includes(type)) return;
  const parent = index >= 0 ? root.flowSteps[index] : null;
  if (parent?.inlineAttack) return;
  if (type !== 'Larva' && !s.decks.attack.length) {
    setMessage('Attack pile is empty.');
    render();
    return;
  }
  mutate(
    () => {
      setRevealCue('attack');
      let result;
      if (type === 'Larva') result = { kind: 'larva', title: 'Larva attack', text: 'Larva attack' };
      else {
        const id = s.decks.attack.shift()!,
          card = CATALOG.attack.find((c) => c.id === id)!;
        s.discards.attack.push(id);
        if (card.reshuffle) {
          s.decks.attack = shuffle([...s.decks.attack, ...s.discards.attack]);
          s.discards.attack = [];
        }
        result = {
          kind: 'attack',
          cardId: id,
          title: card.title,
          type,
          text: card.effects[type],
          reshuffled: !!card.reshuffle,
        };
      }
      if (parent) parent.inlineAttack = result;
      else root.flowSteps.push(result);
      delete root.selectInlineAttacker;
    },
    'Resolved ' + type + ' attack',
  );
}
