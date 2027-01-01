export const ICONS = {
  explore: '<path d="M12 2.8 20 7.4v9.2l-8 4.6-8-4.6V7.4Z"/><path d="M12 8v8M8 12h8"/>',
  attack: '<path d="M6 3c0 7 1 12 4 18M12 3c0 7 1 12 3 16M18 3c0 6 .5 9 2 12M3 6c0 5 .5 8 2 11"/>',
  marker:
    '<path d="M12 3.5 21.5 20h-19Z"/><path d="M9.5 12.5a4 4 0 0 0 0 4.5M14.5 12.5a4 4 0 0 1 0 4.5"/><circle cx="12" cy="14.8" r=".9" fill="currentColor"/>',
  hazard: '<path d="M12 3.5 21.5 20h-19Z"/><path d="M12 9.5v5M12 17v.4"/>',
  queen: '<path d="m3.5 7 4 4L12 4.5l4.500 6.500 4-4-1.800 10.500H5.300Z"/><path d="M5.500 20.500h13"/>',
  round: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  die: '<path d="M12 2.500 21 12l-9 9.500L3 12Z"/><path d="M12 2.500 7.500 13l4.500 3 4.500-3ZM3 12l4.500 1M21 12l-4.500 1M12 16v5.500"/>',
  adult:
    '<path d="M2.500 10.500C3.500 6.500 7.500 4.500 12 4.500c5.500 0 9.500 3.500 9.500 8.500v3h-4l.5 4h-5c-2-1.500-2.500-3.500-3.500-5.500-1.300-2.700-3.500-4-7-4Z"/><path d="M14 16h3.500M14.800 16v1.800M18 11.500l-2.500.8"/>',
  drone:
    '<path d="M2.500 10.500C3.500 6.500 7.500 4.500 12 4.500c5.500 0 9.500 3.500 9.500 8.500v3h-4l.5 4h-5c-2-1.500-2.500-3.500-3.500-5.500-1.300-2.700-3.500-4-7-4Z"/><path d="M14 16h3.500M14.800 16v1.800M18 11.500l-2.500.8M5 6.800 2.500 4M9 4.900 7.500 1.500M13.500 4.600l.5-3.400"/>',
  larva:
    '<path d="M3 18.500c3.500 1.500 4.500-5.500 8-5.500s3 5 6 4 4.500-6 3-9.500-5.500-3-6 0"/><path d="M17 10.500v.4"/>',
};

export function icon(name: keyof typeof ICONS) {
  return '<svg class="tile-icon" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + '</svg>';
}

export function escapeHtml(x: any) {
  return String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}

/** A wide button with a picture: the same rows on every tab. */
export function actionRow(picture: keyof typeof ICONS, title: string, action: string, text = '', attributes = '') {
  return (
    '<button class="choice action-row" data-a="' +
    action +
    '"' +
    attributes +
    '>' +
    icon(picture) +
    '<span><b>' +
    title +
    '</b>' +
    (text ? '<small>' + text + '</small>' : '') +
    '</span></button>'
  );
}

export function button(text: string | number, action: string, cls = '') {
  return '<button class="' + cls + '" data-a="' + action + '">' + text + '</button>';
}

/** Find an element that the page always contains. */
export function find<T extends HTMLElement = HTMLElement>(selector: string): T {
  return document.querySelector<T>(selector)!;
}
