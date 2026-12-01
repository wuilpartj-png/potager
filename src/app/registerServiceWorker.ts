import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

/**
 * Registers the service worker that makes the app installable and usable offline.
 *
 * "prompt" mode (see docs/journal.md, batch 1): a new version installs in the background,
 * then waits. The app shows a banner; the page only reloads when the user clicks
 * "Mettre à jour", or the new version starts at the next launch. No reload during an entry.
 *
 * Not registered by the dev server (npm run dev): use npm run build + npm run preview to test.
 */

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000; // the app often stays open all evening

let updateReady = false;
let applyUpdate: () => Promise<void> = async () => {};
const listeners = new Set<() => void>();

export function registerServiceWorker(): void {
  if (!('serviceWorker' in navigator)) return;
  applyUpdate = registerSW({
    immediate: true,
    onNeedRefresh() {
      updateReady = true;
      listeners.forEach((notify) => notify());
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      setInterval(() => {
        if (navigator.onLine) void registration.update();
      }, UPDATE_CHECK_INTERVAL_MS);
    },
  });
}

/** True once a new version is installed and waiting. */
export function useUpdateReady(): boolean {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => updateReady,
  );
}

/** Activates the waiting version; the page then reloads once. */
export function installUpdate(): Promise<void> {
  return applyUpdate();
}
