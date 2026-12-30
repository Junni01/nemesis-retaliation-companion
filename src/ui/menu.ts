import { PROCEDURES } from '../data/reference';
import { escapeHtml, find } from './html';
import { referenceHTML, setupHTML } from './reference-screens';
import { closeResolutionDialog } from './render';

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
  find<HTMLDialogElement>('#procedure-dialog').showModal();
  find('#procedure-title').focus?.({ preventScroll: true });
  find<HTMLDialogElement>('#procedure-dialog').scrollTop = 0;
});

document.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest<HTMLElement>('[data-menu-open]')) {
    find<HTMLDialogElement>('#side-menu').showModal();
    return;
  }
  if ((e.target as HTMLElement).closest<HTMLElement>('[data-setup-guide]')) {
    find('#procedure-title').textContent = 'Setup instructions';
    find('#procedure-content').innerHTML = setupHTML();
    find<HTMLDialogElement>('#procedure-dialog').showModal();
    find<HTMLDialogElement>('#procedure-dialog').scrollTop = 0;
  }
});

find<HTMLDialogElement>('#side-menu').addEventListener('click', (e) => {
  const menu = find<HTMLDialogElement>('#side-menu');
  if (e.target === menu) {
    const rect = menu.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
      menu.close();
  }
});

find<HTMLDialogElement>('#noise-dialog').addEventListener('cancel', (e) => {
  e.preventDefault();
  closeResolutionDialog();
});

find('#close-resolution-dialog').addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  closeResolutionDialog();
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
  find<HTMLDialogElement>('#procedure-dialog').showModal();
  find<HTMLDialogElement>('#procedure-dialog').scrollTop = 0;
});
