/* Offline readiness and user-controlled updates; game state stays in localStorage. */

let registration: ServiceWorkerRegistration | undefined,
  status = 'Preparing offline copy…',
  applyUpdate = false,
  installFailure = '';
const show = () => {
  const label = document.getElementById('offline-status');
  if (label) label.textContent = status;
  const retry = document.getElementById('offline-retry');
  if (retry) retry.hidden = !installFailure;
  const button = document.getElementById('app-update');
  if (button) button.hidden = !registration?.waiting;
};
new MutationObserver(show).observe(document.getElementById('view')!, { childList: true });
const ready = () => {
  status = registration?.waiting ? 'Ready offline. An update is available.' : 'Ready offline.';
  show();
};
document.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('#offline-retry')) {
    location.reload();
    return;
  }
  if (!(e.target as HTMLElement).closest('#app-update') || !registration?.waiting) return;
  // Existing app persistence is synchronous. Never reload just because an update arrives.
  applyUpdate = true;
  registration.waiting.postMessage({ type: 'APPLY_UPDATE' });
});
function setUp() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    status = 'Offline installation is unavailable here. Open the hosted app in Safari.';
    show();
    return;
  }
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data?.type === 'OFFLINE_INSTALL_FAILED') {
      installFailure = event.data.message;
      status = installFailure;
      show();
    }
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (applyUpdate) location.reload();
    else ready();
  });
  navigator.serviceWorker
    .register('./sw.js', { scope: './', updateViaCache: 'none' })
    .then((reg) => {
      registration = reg;
      if (reg.active) ready();
      const observe = (worker: ServiceWorker | null) =>
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'activated' || worker.state === 'installed') {
            if (reg.active || reg.waiting) ready();
          }
          if (worker.state === 'redundant' && !reg.active) {
            status = installFailure || 'Offline copy could not be saved. Reconnect and try again.';
            installFailure = status;
            show();
          }
        });
      observe(reg.installing);
      reg.addEventListener('updatefound', () => observe(reg.installing));
      navigator.serviceWorker.ready.then(ready);
      if (navigator.onLine) reg.update().catch(() => {});
    })
    .catch(() => {
      installFailure = 'blocked';
      status =
        'Offline setup was blocked. Reconnect and reload; if it persists, this hosting service may not support offline installation.';
      show();
    });
}
setUp();

export {};
