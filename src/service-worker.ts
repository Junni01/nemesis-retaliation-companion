/* Keeps the app playable offline. Never cache authentication pages. */
declare const self: ServiceWorkerGlobalScope;
// The build replaces BUILD_HASH with a hash of every published file, so each release is a new cache.
const CACHE = 'retaliation-shell-BUILD_HASH';
const SHELL = [
  './',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './data-source/LICENSE.txt',
];
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      let failure = 'The app page could not be downloaded. Open the app online, sign in if asked, and try again.';
      try {
        const entries: [string, Response][] = [];
        for (const path of SHELL) {
          const essential = path === './';
          try {
            const url = new URL(path, self.registration.scope).href;
            const response = await fetch(url, { cache: 'reload', credentials: 'same-origin' });
            if (!response.ok || response.type === 'opaque') throw new Error('App file unavailable');
            if (response.url && new URL(response.url).origin !== self.location.origin)
              throw new Error('Sign-in required');
            if (path === './') {
              const html = await response.clone().text();
              if (!html.includes('retaliation-app') || !html.includes('offline-shell'))
                throw new Error('Not the app shell');
            }
            // Normalize a legitimate same-origin redirect before storing a navigation response.
            const headers = new Headers(response.headers);
            headers.delete('content-encoding');
            headers.delete('content-length');
            entries.push([url, new Response(await response.arrayBuffer(), { status: 200, headers })]);
          } catch (error) {
            if (essential) {
              throw error;
            }
            // Icons, installation metadata and the license are optional for playing offline.
          }
        }
        failure = 'Your browser could not store the offline copy. Check that the phone has free storage and try again.';
        const cache = await caches.open(CACHE);
        await Promise.all(entries.map(([url, response]) => cache.put(url, response)));
      } catch (error) {
        const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of windows) client.postMessage({ type: 'OFFLINE_INSTALL_FAILED', message: failure });
        throw error;
      }
      // Updates still wait for an explicit Update app click or for all old windows to close.
    })(),
  );
});
self.addEventListener('message', (event) => {
  if (event.data?.type === 'APPLY_UPDATE') self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith('retaliation-shell-') && name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const root = new URL(self.registration.scope);
  const isAppNavigation =
    event.request.mode === 'navigate' &&
    (url.pathname === root.pathname || url.pathname === root.pathname + 'index.html');
  const knownAsset = SHELL.some((path) => new URL(path, root).pathname === url.pathname);
  if (!isAppNavigation && !knownAsset) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(isAppNavigation ? root.href : url.origin + url.pathname);
      return cached || fetch(event.request);
    })(),
  );
});

export {};
