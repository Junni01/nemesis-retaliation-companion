import { PROCEDURES } from '../data/reference';
import { escapeHtml, find } from './html';
import { referenceHTML, setupHTML } from './reference-screens';
import { closePanel, openPanel, toggleMenu } from './panels';

document.addEventListener('input', (e) => {
  const search = e.target as HTMLInputElement;
  if (search.id !== 'reference-search') return;
  const words = search.value.toLowerCase().trim().split(/\s+/);
  let count = 0;
  document.querySelectorAll<HTMLElement>('[data-reference-search]').forEach((entry) => {
    entry.hidden = !words.every((word) => entry.dataset.referenceSearch!.includes(word));
    if (!entry.hidden) count++;
  });
  find('#reference-empty').hidden = !!count;
});

document.addEventListener('click', (e) => {
  const trigger = (e.target as HTMLElement).closest<HTMLElement>('[data-reference]');
  if (!trigger) return;
  const kind = trigger.dataset.reference;
  find('#procedure-title').textContent = kind === 'rooms' ? 'Room reference' : 'Objective reference';
  find('#procedure-content').innerHTML = referenceHTML(kind!);
  openPanel('#procedure-dialog');
  find('#procedure-title').focus?.({ preventScroll: true });
});

document.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest<HTMLElement>('[data-menu-open]')) {
    toggleMenu();
    return;
  }
  if ((e.target as HTMLElement).closest<HTMLElement>('[data-panel-close]')) {
    closePanel();
    return;
  }
  if ((e.target as HTMLElement).closest<HTMLElement>('[data-setup-guide]')) {
    find('#procedure-title').textContent = 'Game setup';
    find('#procedure-content').innerHTML = setupHTML().replace('<h1>Game setup</h1>', '');
    openPanel('#procedure-dialog');
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closePanel();
});

document.addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest<HTMLElement>('[data-procedure]');
  if (!button) return;
  const [title, page, steps, source] = PROCEDURES[button.dataset.procedure!];
  find('#procedure-title').textContent = title;
  find('#procedure-content').innerHTML =
    '<ol>' +
    steps.map((step) => '<li>' + escapeHtml(step) + '</li>').join('') +
    '</ol><p class="note">' +
    escapeHtml(source || 'Rulebook · page ' + page) +
    '</p>';
  openPanel('#procedure-dialog');
});
