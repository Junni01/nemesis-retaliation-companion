import type { Result } from '../game/types';
import { CATALOG } from '../data/catalog';
import { TOKENS } from '../data/tokens';

/** A rule that stays out of sight until someone asks for it. */
export function helpHTML(...sections: string[]) {
  const content = sections.filter(Boolean).join('');
  return content ? '<details class="help"><summary>Help</summary>' + content + '</details>' : '';
}

export function rule(title: string, body: string) {
  return '<section class="help-item"><h3>' + title + '</h3>' + body + '</section>';
}

/** One HELP button for each screen, at its end, with every rule listed once. */
export function gatherHelp(html: string) {
  const rules = new Set<string>();
  const screen = html.replace(/<details class="help"><summary>Help<\/summary>([\s\S]*?)<\/details>/g, (_, content) => {
    for (const item of content.match(/<section class="help-item">[\s\S]*?<\/section>/g) || []) rules.add(item);
    return '';
  });
  const help = helpHTML(...rules),
    end = '</div></div>';
  // Beside a picture, HELP belongs to the column with the instructions.
  return screen.includes('class="console"') && screen.endsWith(end)
    ? screen.slice(0, -end.length) + help + end
    : screen + help;
}

export function markerLimitNote(text: string) {
  return /(Malfunction|Fire) marker/.test(text)
    ? rule(
        'Markers run out',
        '<p>No Malfunction markers left: place a Fire marker in that room instead, if possible. No Fire markers left: the Facility is destroyed and the game ends.</p>',
      )
    : '';
}

export function ruleReminders(r: Result) {
  const sections = [];
  const capacity =
    '<strong>Corridor capacity: 6.</strong> The Queen counts as 4; every other Intruder counts as 1. Prioritize larger Intruders. When moving, swap larger Intruders with smaller ones if necessary; when placing, remove smaller ones as necessary. Any remaining overflow does not move or get placed.';
  const prevention =
    'Each Secure token prevents one incoming attack and is discarded. Other prevention may apply. Do not draw a card for a prevented attack. Larvae use their special attack instead of a card.';
  const placed = (count: number, type: string) =>
    '<strong>If Characters are there: ' +
    count +
    ' ' +
    type +
    ' attack' +
    (count === 1 ? '' : 's') +
    '.</strong> Each Intruder placed in the room immediately attempts one attack, unless the effect explicitly says otherwise. ' +
    prevention;
  if (r.kind === 'event') {
    const c = CATALOG.event.find((c) => c.id === r.cardId || c.title === r.title);
    if (c && !c.noMovement) {
      sections.push({
        title: 'Movement reminder',
        body:
          '<strong>Into a room with Characters: only 1 Intruder from each corridor moves in—the largest.</strong> It immediately attempts one attack; the others stay in that corridor. Intruders already in a room with Characters stay in combat. ' +
          prevention,
      });
      sections.push({ title: 'Corridor limit', body: capacity });
      sections.push({
        title: 'Doors and empty rooms',
        body: 'Rooms have no Intruder capacity limit. A closed door is destroyed instead of the Intruders moving through it.',
      });
    }
    if (c?.title === 'Hatching') sections.push({ title: 'Nest placement', body: placed(1, 'Larva') });
    if (c?.title === 'Egg Protection') sections.push({ title: 'Nest placement', body: placed(2, 'Drone') });
    if (c?.title === 'Protect & Serve')
      sections.push({
        title: 'Placement exception',
        body: 'The 2 Drones placed beside the Queen by this Event <strong>do not attack</strong>.',
      });
  }
  if (r.kind === 'token') {
    const token = TOKENS[r.tokenId!];
    if (r.type === 'Hazard' && token?.type !== 'Blank')
      sections.push({
        title: 'Room placement reminder',
        body:
          '<strong>If this result places an Intruder in a room with Characters: 1 incoming attack.</strong> ' +
          prevention +
          ' If this result activates the Queen instead, follow her activation instructions.',
      });
    if (r.type === 'Noise marker' && token?.type !== 'Blank')
      sections.push({ title: 'Corridor limit', body: capacity });
  }
  if (r.kind === 'explore') {
    const c = CATALOG.explore.find((c) => c.id === r.cardId || c.title === r.title);
    if (/Adults in the Corridor/i.test(c?.entrance || ''))
      sections.push({
        title: 'Corridor placement',
        body: capacity + ' Placing Intruders in a corridor does not itself cause a room-entry attack.',
      });
  }
  if (r.kind === 'noise' && r.value !== 'Hazard')
    sections.push({
      title: 'Intruders in a matching corridor',
      body:
        '<strong>The largest Intruder from each matching corridor enters your room and attempts one attack.</strong> Resolve existing Noise markers and new Noise markers according to the Noise roll instructions. ' +
        prevention,
    });
  return sections.map((x) => rule(x.title, '<p>' + x.body + '</p>')).join('');
}

export function targetingReminder(routes = true) {
  return rule(
    'Target: closest Character',
    '<ol><li>Choose the closest Character, using the shortest route. Ignore Doors when measuring.</li><li>If Characters tie: choose the Character triggering this effect, if they are among the tied targets.</li><li>If still tied, or no Character triggered the effect: choose the tied Character first in turn order (starting with the Starting Player).</li></ol>' +
      (routes
        ? '<p><strong>Equal routes to that target:</strong> use the route whose next Corridor or Room has the lowest ID. If that corridor is full, use another equally short route if possible; otherwise move only the Intruders that fit.</p><p>A closed Door is destroyed instead of moving through it. Intruders already sharing a room with a Character stay in combat.</p>'
        : ''),
  );
}

export function attackPrevention() {
  return rule(
    'Preventing an attack',
    '<p><strong>Assault Shotgun:</strong> spend all Ammo from that weapon, deal 1 Hit to the Intruder and prevent its attack.</p><p><strong>Bayonet:</strong> place a Malfunction marker on the Bayonet to prevent the attack.</p><p><strong>Stay Calm:</strong> the Officer can prevent an Intruder attack on a Character in the Officer’s room.</p><p><strong>Duck And Cover:</strong> its reaction redirects the attack to another Character in the room; choose the new target before drawing. Its movement effect prevents 1 attack.</p><p><strong>Flashbang, Tactical Retreat, Breakthrough:</strong> prevent attacks during the movement specified by the component. <strong>Shoot First:</strong> resolve its optional Shoot or Burst before the attack when applicable.</p><p>Movement-only prevention does not cover attacks from a subsequent Hazard roll. Pay costs and resolve hits on the table. If the attack is prevented, cancel without drawing.</p>',
  );
}

export function attackModifiers() {
  return rule(
    'Armor effects',
    '<p><strong>Tactical Armor:</strong> lose 1 HP fewer whenever an Intruder Attack makes you lose HP.</p><p><strong>Biohazard Armor:</strong> whenever you gain a Contamination, lose 1 HP instead.</p>',
  );
}

export function componentSource() {
  return '<details class="exploration-rules"><summary>About</summary><p>Card text: <a href="https://github.com/metapone/Nemesis-Retaliation-Data" target="_blank" rel="noopener">Nemesis Retaliation Data</a>.</p><p><a href="data-source/LICENSE.txt">GPL-3.0 license</a></p><p>Font: VT323, <a href="data-source/VT323-OFL.txt">Open Font License</a>.</p></details>';
}
