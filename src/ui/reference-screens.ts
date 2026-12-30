import { OBJECTIVE_REFERENCE, ROOM_REFERENCE, SETUP_SECTIONS } from '../data/reference';
import { s } from '../game/state';
import { button, escapeHtml } from './html';

export function referenceHTML(kind: string) {
  const entries = kind === 'rooms' ? ROOM_REFERENCE : OBJECTIVE_REFERENCE;
  let h =
    '<label class="reference-search">Search ' +
    (kind === 'rooms' ? 'rooms' : 'Objectives and Mission Tasks') +
    '<input id="reference-search" type="search" autocomplete="off" placeholder="' +
    (kind === 'rooms' ? 'Name, number or room type' : 'Name, type or requirement') +
    '"></label>';
  if (kind === 'objectives')
    h +=
      '<details class="reference-entry"><summary>Objective terms and end-game checks</summary>' +
      [
        [
          'Fulfilled',
          'Check all conditions at game end. It does not matter which player or non-player effect fulfilled them.',
        ],
        [
          'Survivor',
          'A Character who has not died during the game or the final Eclosion check. Characters who neither Escaped nor Hibernated die after Round 14.',
        ],
        [
          'Escape',
          'Leaving by Lander or Escape Shuttle; Hibernation is not Escape. An Escaped Character still counts as Escaped even if they die in final checks.',
        ],
        ['Data token', 'Obtained from the Server Room; it cannot be lost or traded.'],
        [
          'Facility destruction',
          'Kills all Characters who have not Escaped, including Hibernated Characters, and all Intruders. The Nest is destroyed. Autodestruction or exhausted Fire markers can cause this.',
        ],
        ['Queen is dead', 'The Queen Health pile is empty, or the Facility is destroyed.'],
        [
          'Nest is destroyed',
          'The Facility is destroyed, or Characters have taken or destroyed all Eggs from the Section C Eggs space.',
        ],
      ]
        .map(
          ([title, text]) =>
            '<h3>' + escapeHtml(title) + '</h3><p class="reference-effect">' + escapeHtml(text) + '</p>',
        )
        .join('') +
      '</details>';
  if (kind === 'objectives')
    h +=
      '<p class="note">Reference only. Objectives remain secret and are resolved using your physical cards. Solo/Coop entries apply only to that mode.</p>';
  h += entries
    .map((entry) => {
      const meta =
        kind === 'rooms'
          ? 'Room ' + entry.number + ' · ' + entry.group
          : entry.group + (entry.players ? ' · ' + entry.players + ' players' : '');
      const search = [entry.title, meta, entry.text, entry.items || '', ...(entry.notes || []).map((x) => x.text)]
        .join(' ')
        .toLowerCase();
      return (
        '<details class="reference-entry" data-reference-search="' +
        escapeHtml(search) +
        '"><summary>' +
        escapeHtml(entry.title) +
        '<small>' +
        escapeHtml(meta) +
        '</small></summary>' +
        (kind === 'rooms'
          ? '<p class="reference-meta">Computer: ' +
            escapeHtml(entry.computer) +
            ' · Items: ' +
            escapeHtml(entry.items) +
            '</p>'
          : '') +
        entry.text
          .split(/\n+/)
          .filter(Boolean)
          .map((line) =>
            line === 'OR' || line === 'AND'
              ? '<p class="reference-join">' + line + '</p>'
              : '<p class="reference-effect">' + escapeHtml(line) + '</p>',
          )
          .join('') +
        ((entry.notes || []).length
          ? '<h3>Rules and clarifications</h3><ul class="reference-notes">' +
            entry.notes
              .map((note) => '<li>' + escapeHtml(note.text) + '<small>' + escapeHtml(note.source) + '</small></li>')
              .join('') +
            '</ul>'
          : '') +
        (kind === 'rooms'
          ? '<details class="room-common"><summary>General room rules</summary><ul class="reference-notes">' +
            entry
              .commonRules!.map(
                (note) => '<li>' + escapeHtml(note.text) + '<small>' + escapeHtml(note.source) + '</small></li>',
              )
              .join('') +
            '</ul></details>'
          : '') +
        '</details>'
      );
    })
    .join('');
  return (
    h +
    '<p id="reference-empty" hidden>No matching entries.</p><p class="note">Base-game entries checked against the official Rooms and Objectives Help Sheets. Clarifications: rulebook and official FAQ v1.2 (8 June 2026). Solo/Coop entries: Nemesis Retaliation Data, with FAQ errata.</p>'
  );
}

export function setupHTML(start = false) {
  return (
    '<h1>Game setup</h1><p>For ' +
    s.players +
    ' players · Base game</p>' +
    SETUP_SECTIONS.map(
      ([title, steps], i) =>
        '<details class="setup-section" ' +
        (i === 0 ? 'open' : '') +
        '><summary>' +
        escapeHtml(i + 1 + '. ' + title) +
        '</summary><ol>' +
        steps.map((step) => '<li>' + escapeHtml(step.replace('{ADULTS}', String(3 + s.players))) + '</li>').join('') +
        '</ol></details>',
    ).join('') +
    '<p class="note">Adapted from rulebook pages 8–10. Follow any scenario or expansion changes separately.</p>' +
    (start ? '<div class="actions">' + button('Setup complete · Start playing', 'home', 'primary') + '</div>' : '')
  );
}
