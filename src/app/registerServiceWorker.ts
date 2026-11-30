import { registerSW } from 'virtual:pwa-register';

/**
 * Registers the service worker that makes the app installable and usable offline.
 * In "autoUpdate" mode a new version takes over and the page reloads by itself.
 * Not registered by the dev server (npm run dev): use npm run build + npm run preview to test.
 */
export function registerServiceWorker(): void {
  if (!('serviceWorker' in navigator)) return;
  registerSW({ immediate: true });
}
