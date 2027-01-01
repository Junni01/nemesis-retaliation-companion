import type { CardKind, GameState } from '../game/types';
import { CATALOG } from '../data/catalog';
import { LAST_ROUND } from '../game/constants';
import { TOKENS } from '../data/tokens';
import { s } from '../game/state';
import { button, escapeHtml } from './html';

// iPad readouts on the Round tab. Everything shown is real game data; the phone keeps it in the menu.
export function vitalsPath(level: number) {
  let d = 'M0 30';
  for (let i = 0; i < 5; i++) {
    const x = i * 60,
      y = (n: number) => (30 - n * level).toFixed(1);
    d += level
      ? ' H' +
        (x + 16) +
        ' L' +
        (x + 20) +
        ' ' +
        y(5) +
        ' L' +
        (x + 24) +
        ' 30 H' +
        (x + 28) +
        ' L' +
        (x + 32) +
        ' ' +
        y(-7) +
        ' L' +
        (x + 37) +
        ' ' +
        y(26) +
        ' L' +
        (x + 42) +
        ' ' +
        y(-14) +
        ' L' +
        (x + 46) +
        ' 30'
      : '';
  }
  return d + ' H300';
}

/** The round and the Queen, in one line above every tab. */
export function homeStatusHTML(s: GameState) {
  const queen = s.decks.queen.length;
  return (
    '<p class="home-status">Cycle <b>' +
    String(s.round).padStart(2, '0') +
    '/' +
    LAST_ROUND +
    '</b> <span>Queen <b' +
    (queen ? '>' + queen + '/' + CATALOG.queen.length : ' class="dead">Dead') +
    '</b></span></p>'
  );
}

export function telemetryHTML(s: GameState) {
  const queen = s.decks.queen.length,
    total = CATALOG.queen.length;
  const bar = (name: string, left: number, all: number) =>
    '<div class="gauge"><span>' +
    name +
    '</span><span class="gauge-bar" style="--n:' +
    all +
    ';--v:' +
    left +
    '"></span><b>' +
    left +
    '/' +
    all +
    '</b></div>';
  return (
    '<div class="telemetry"><section class="readout"><h2>Queen vitals</h2><svg class="vitals' +
    (queen ? '' : ' flat') +
    '" viewBox="0 0 300 48" preserveAspectRatio="none" aria-hidden="true"><path d="' +
    vitalsPath(queen ? 0.3 + (0.7 * queen) / total : 0) +
    '"/><path class="vitals-pulse" pathLength="100" d="' +
    vitalsPath(queen ? 0.3 + (0.7 * queen) / total : 0) +
    '"/></svg>' +
    (queen ? bar('Health', queen, total) : '<p class="flatline">No signal · Queen dead</p>') +
    '</section><section class="readout"><h2>Data banks</h2>' +
    bar('Event', s.decks.event.length, CATALOG.event.length) +
    bar('Survey', s.decks.explore.length, CATALOG.explore.length) +
    bar('Hostile', s.decks.attack.length, CATALOG.attack.length) +
    '<div class="gauge"><span>Nest</span><span></span><b>' +
    s.bag.length +
    ' tokens</b></div></section><section class="readout"><h2>Log</h2><ol class="log-lines">' +
    (s.log
      .slice(0, 4)
      .map((x) => '<li>' + escapeHtml(x.text) + '</li>')
      .join('') || '<li>No entries</li>') +
    '</ol></section></div>'
  );
}

export function bag() {
  return (
    '<div class="panel">' +
    (['Adult', 'Drone', 'Larva', 'Queen'] as const)
      .map(
        (t) =>
          '<div class="row"><span>' +
          t +
          ' · ' +
          s.bag.filter((id) => TOKENS[id].type === t).length +
          ' in bag / ' +
          s.reserve[t].length +
          ' reserve</span><div>' +
          button('−', 'remove:' + t) +
          button('+', 'add:' + t) +
          '</div></div>',
      )
      .join('') +
    '</div>'
  );
}

export function inventoryHTML() {
  const list = (labels: string[]) => {
    const counts: Record<string, number> = {};
    for (const name of labels) counts[name] = (counts[name] || 0) + 1;
    return labels.length
      ? '<ul>' +
          Object.entries(counts)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([name, n]) => '<li>' + escapeHtml(name) + ' × ' + n + '</li>')
            .join('') +
          '</ul>'
      : '<p>Empty</p>';
  };
  const cards = (kind: CardKind, ids: string[]) =>
    list(
      ids.map((id) => {
        const c = (CATALOG[kind] as any[]).find((c) => c.id === id);
        return (
          c.title +
          (kind === 'attack'
            ? ' · ' + c.effects.Adult
            : kind === 'explore'
              ? ' · ' + c.corridors.join('/') + ' · ' + c.entrance
              : '')
        );
      }),
    );
  let h =
    '<div class="row"><span>Cycle</span><b>' +
    s.round +
    ' / ' +
    LAST_ROUND +
    '</b></div><div class="row"><span>Queen health</span><b>' +
    (s.decks.queen.length ? s.decks.queen.length + ' / ' + CATALOG.queen.length : 'Dead') +
    '</b></div>';
  for (const kind of ['event', 'explore', 'attack'] as const)
    h +=
      '<details class="inventory"><summary>' +
      { event: 'Events', explore: 'Exploration', attack: 'Attacks' }[kind] +
      ' <b>' +
      s.decks[kind].length +
      ' / ' +
      CATALOG[kind].length +
      '</b></summary><details><summary>Deck (' +
      s.decks[kind].length +
      ')</summary>' +
      cards(kind, s.decks[kind]) +
      '</details><details><summary>Discard (' +
      s.discards[kind].length +
      ')</summary>' +
      cards(kind, s.discards[kind]) +
      '</details>' +
      (kind === 'explore'
        ? '<details><summary>Removed (' + s.removed.length + ')</summary>' + cards(kind, s.removed) + '</details>'
        : '') +
      '</details>';
  const tokens = (ids: string[]) =>
    list(
      ids.map((id) => {
        const t = TOKENS[id];
        return t.type + (['Adult', 'Drone'].includes(t.type) ? ' · ' + t.back : '');
      }),
    );
  h +=
    '<details class="inventory"><summary>Bag tokens <b>' +
    s.bag.length +
    '</b></summary>' +
    ['Blank', 'Queen', 'Drone', 'Adult', 'Larva']
      .map(
        (type) =>
          '<details><summary>' +
          type +
          ' (' +
          s.bag.filter((id) => TOKENS[id].type === type).length +
          ')</summary>' +
          tokens(s.bag.filter((id) => TOKENS[id].type === type)) +
          '</details>',
      )
      .join('') +
    '<h3>Reserves</h3>' +
    (['Queen', 'Drone', 'Adult', 'Larva'] as const)
      .map(
        (type) =>
          '<details><summary>' +
          type +
          ' (' +
          s.reserve[type].length +
          ')</summary>' +
          tokens(s.reserve[type]) +
          '</details>',
      )
      .join('') +
    '</details><div class="row"><span>Players</span><b>' +
    s.players +
    '</b></div>';
  return h;
}
