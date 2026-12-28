import type { SyncStatus } from '../data/sync.ts';

/**
 * Whether the "save failed" strip is shown. It stays while a new try is running, even when another
 * folder was just connected and nothing is written yet: it only leaves after a save that worked.
 */
export function showsSaveError(shownBefore: boolean, { mode, saving }: Pick<SyncStatus, 'mode' | 'saving'>): boolean {
  return mode === 'error' || (shownBefore && mode === 'connected' && saving);
}
