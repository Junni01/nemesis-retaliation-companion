import type { Result } from '../game/types';
import { CATALOG } from '../data/catalog';
import { actionRow, button, escapeHtml } from './html';
import { attackModifiers, helpHTML } from './reminders';

export function attackerChoices(selected: string | undefined, inline = false) {
  return (
    '<div class="choices attackers">' +
    (
      [
        ['adult', 'Adult'],
        ['drone', 'Drone'],
        ['queen', 'Queen'],
        ['larva', 'Larva'],
      ] as const
    )
      .map(([picture, type]) =>
        actionRow(
          picture,
          type,
          (inline ? 'selectinline:' : 'selectattacker:') + type,
          '',
          ' aria-pressed="' + (type === selected) + '"',
        ),
      )
      .join('') +
    '</div><div class="actions">' +
    (selected
      ? button(
          selected === 'Larva' ? 'Brace for contact · No card' : 'Brace for contact',
          inline ? 'confirminline' : 'confirmattack',
          'primary',
        )
      : '<button disabled>Brace for contact</button>') +
    '</div>'
  );
}

export function attackEffectSections(card: any, type: string) {
  const effects = (...lines: string[]) => lines;
  const branch = (condition: string, lines: string[], lethal = false, note = '') => ({
    condition,
    lines,
    lethal,
    note,
  });
  if (card.title === 'Bite')
    return [
      branch('If you are Heavily Injured', effects('You die.'), true),
      branch('Otherwise', effects('Gain 1 Serious Wound', 'Gain 1 Contamination')),
    ];
  if (card.title === 'Tail Attack' && type === 'Queen')
    return [
      branch('If you are Injured or Heavily Injured', effects('You die.'), true),
      branch('Otherwise', effects('Gain 1 Serious Wound', 'Gain 1 Contamination')),
    ];
  if (card.title === 'Deadly Claws' && type === 'Drone')
    return [
      branch('If you are Heavily Injured', effects('You die.'), true),
      branch('Otherwise, if you are Injured', effects('Gain 1 Serious Wound')),
      branch('Otherwise', effects('Gain 2 Serious Wounds')),
    ];
  if (card.title === 'Fury' && type !== 'Adult')
    return [
      branch('All Heavily Injured Characters in your room', effects('They die.'), true),
      branch('Each other Character in that room', effects('Gain 1 Serious Wound', 'Gain 1 Contamination')),
    ];
  if (card.title === 'Blood Sense' && type !== 'Adult')
    return [
      branch('Always', effects('Lose 2 HP')),
      branch(
        'If you are moving',
        effects('Place the attacking Intruder in the room where your movement ends.'),
        false,
        'It does not attack again.',
      ),
    ];
  if (card.title === 'Infecting' && type === 'Queen')
    return [
      branch('Always', effects('Gain 1 Contamination')),
      branch('If you are not infected with a Larva', effects('Place 1 Larva on your Character board.')),
    ];
  if (card.title === 'Miss') return [branch('', effects('Nothing happens.'))];
  return [
    branch(
      '',
      (card.effects[type] || card.text)
        .split(/\.\s+/)
        .map((line: string) => line.replace(/\.$/, ''))
        .filter(Boolean),
    ),
  ];
}

export function attackReveal(r: Result) {
  const card = CATALOG.attack.find((c) => c.id === r.cardId);
  if (!card) return '<div class="panel instructions">' + escapeHtml(r.text) + '</div>' + button('Acknowledged', 'done');
  let h =
    '<h1>' +
    escapeHtml(card.title) +
    '</h1><p class="attack-subtitle">' +
    escapeHtml(r.type) +
    ' attack</p><div class="attack-effects">';
  for (const part of attackEffectSections(card, r.type!))
    h +=
      '<section class="attack-branch ' +
      (part.lethal ? 'lethal' : card.title === 'Miss' ? '' : 'danger') +
      '">' +
      (part.condition ? '<h2 class="attack-condition">' + escapeHtml(part.condition) + '</h2>' : '') +
      '<div class="attack-effect-lines">' +
      part.lines.map((line) => '<p class="attack-effect-line">' + escapeHtml(line) + '</p>').join('') +
      '</div>' +
      (part.note ? '<p class="attack-effect-note">' + escapeHtml(part.note) + '</p>' : '') +
      '</section>';
  h += '</div>';
  if (r.reshuffled) h += '<p class="attack-complete">Intruder Attack deck reshuffled, including this card.</p>';
  h += '<div class="actions">' + button('Acknowledged', 'done', 'primary') + '</div>' + helpHTML(attackModifiers());
  if (!r.reshuffled)
    h +=
      '<details class="exploration-rules attack-controls"><summary>Reshuffle</summary><p>Only when a component tells you to.</p>' +
      button('Reshuffle attack deck', 'shuffle:attack') +
      '</details>';
  return h;
}

/** A Larva draws no card. */
export const larvaAttackSteps =
  '<section class="attack-branch danger"><div class="attack-effect-lines"><p class="attack-effect-line">Gain 1 Contamination in your discard pile.</p><p class="attack-effect-line">Place the attacking Larva on your Character board. If you already have one, discard it instead.</p></div></section>';

export function larvaAttackReveal() {
  return (
    '<h1>Larva attack</h1>' +
    larvaAttackSteps +
    '<div class="actions">' +
    button('Acknowledged', 'done', 'primary') +
    '</div>'
  );
}
