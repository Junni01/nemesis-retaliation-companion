// The menu, references and New game open in place of the game screen and return to it.
import { find } from './html';

type Panel = '#side-menu' | '#procedure-dialog' | '#new';
const PANELS: Panel[] = ['#side-menu', '#procedure-dialog', '#new'];
/** Open panels, newest last, each with the scroll position to return to. */
let openPanels: { panel: Panel; scroll: number }[] = [];

function showTopPanel(scroll: number) {
  const top = openPanels.at(-1)?.panel;
  for (const panel of PANELS) find(panel).hidden = panel !== top;
  document.body?.classList?.toggle('panel-open', !!top);
  globalThis.scrollTo?.({ top: scroll, left: 0, behavior: 'instant' });
}

export function openPanel(panel: Panel) {
  openPanels = openPanels.filter((x) => x.panel !== panel);
  openPanels.push({ panel, scroll: globalThis.scrollY || 0 });
  showTopPanel(0);
}

export function closePanel() {
  const closed = openPanels.pop();
  if (closed) showTopPanel(closed.scroll);
}

export function closeAllPanels() {
  if (!openPanels.length) return;
  const scroll = openPanels[0].scroll;
  openPanels = [];
  showTopPanel(scroll);
}

export function toggleMenu() {
  if (openPanels.length) closeAllPanels();
  else openPanel('#side-menu');
}
