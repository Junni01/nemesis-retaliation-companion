import type { AttackCard, Card, CardKind, EventCard, ExplorationCard, QueenCard } from './types';
import { CATALOG } from '../data/catalog';
import { inlineNoiseAttack } from './attacks';
import { addFromReserve, resolveToken } from './bag';
import { rollNoise } from './noise';
import { ensureNoiseDialog, suspendAttackParent } from './resolution';
import { mutate, page, s, setMessage } from './state';
import { shuffle } from './util';
import { setRevealCue } from '../ui/effects';
import { render } from '../ui/render';

export function applyEventBag() {
  let r = s.result;
  if (r?.kind !== 'event' || !r.bagEffect || r.bagApplied || (r.bagEffect === 'queens' && !s.decks.queen.length))
    return;
  mutate(() => {
    r.text +=
      '\n\nBAG UPDATE: ' +
      (r.bagEffect === 'queens' ? addFromReserve('Queen', s.reserve.Queen.length) : addFromReserve('Drone', 2));
    r.bagApplied = true;
  }, 'Applied conditional Event bag effect');
}

/** A card of any kind, for reading fields that only some kinds have. */
type AnyCard = Card &
  Partial<Omit<AttackCard, 'kind'> & Omit<QueenCard, 'kind'> & Omit<ExplorationCard, 'kind'> & Omit<EventCard, 'kind'>>;

export function draw(kind: CardKind, type = '') {
  if (kind === 'attack' && s.result?.inlineNoise) {
    inlineNoiseAttack(type);
    return;
  }
  if (kind === 'event' && s.eventDrawnRound === s.round) {
    setMessage('Event already drawn this round.');
    render();
    return;
  }
  if (s.result && !(kind === 'attack' && s.page === 'attack')) {
    setMessage('Finish this first.');
    page('result');
    return;
  }
  if (kind === 'queen') type = 'Character';
  if (!s.decks[kind].length && !(kind === 'explore' && s.discards.explore.length)) {
    setMessage('This pile is empty.');
    render();
    return;
  }
  mutate(
    () => {
      let additionalDiscarded = 0;
      setRevealCue(kind);
      if (kind === 'event') s.eventDrawnRound = s.round;
      if (kind === 'attack' && (s.result || s.noiseDialog)) suspendAttackParent();
      if (!s.decks[kind].length) {
        s.decks[kind] = shuffle(s.discards[kind]);
        s.discards[kind] = [];
      }
      let id = s.decks[kind].shift()!,
        c = (CATALOG[kind] as AnyCard[]).find((x) => x.id === id)!,
        text = c.effects?.[type] || c.text;
      if (kind === 'queen') {
        let additional = s.decks.queen.splice(0, c.extra);
        additionalDiscarded = additional.length;
        s.discards.queen.push(...additional);
        text =
          'Discard ' +
          c.extra +
          ' additional card(s) without revealing them.\n\n' +
          (text + (c.effect === 'tokens' ? '\n' + addFromReserve('Queen', s.reserve.Queen.length) : '')) +
          '\n\nReset the physical Hits track to 0.';
        if (!s.decks.queen.length)
          text +=
            '\n\nQUEEN DEAD: resolve this effect even though she died. Remove her model and use the Queen-dead help sheet.';
      }
      if (kind === 'explore' && c.remove) {
        s.removed.push(id);
        text += '\n\nRemove this card permanently, even if entrance effects are skipped.';
      } else s.discards[kind].push(id);
      if (['attack', 'event'].includes(kind) && c.reshuffle) {
        s.decks[kind] = shuffle([...s.decks[kind], ...s.discards[kind]]);
        s.discards[kind] = [];
        text += '\n\nDeck reshuffled, including this card.';
      }
      s.result = {
        kind,
        additionalDiscarded,
        cardId: c.id,
        title: c.title,
        text,
        type,
        image: c.image || null,
        source: c.source || null,
        manual: !!c.manual,
        reshuffled: !!c.reshuffle,
        bagEffect: c.bagEffect || null,
        bagApplied: false,
      };
      s.page = 'result';
    },
    'Drew ' + kind + (type ? ' · ' + type : ''),
  );
}

export function resolveExplorationEntrance() {
  if (s.result?.kind !== 'explore' || s.result.entranceResolved) return;
  const c = CATALOG.explore.find((c) => c.id === s.result!.cardId || c.title === s.result!.title);
  if (!c) return;
  mutate(() => {
    s.result!.entranceResolved = true;
    if (c.entrance.includes('Hazard')) {
      if (!s.result!.ignoreHazard) {
        ensureNoiseDialog();
        resolveToken('Hazard');
      }
    } else if (c.entrance.includes('Noise roll')) rollNoise();
  }, 'Resolved Exploration entrance');
}
