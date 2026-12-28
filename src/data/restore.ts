import { localDate } from './backups.ts';
import { parse, serialize } from './fileFormat.ts';
import type { DataStore } from './store.ts';
import type { FolderSync } from './sync.ts';

/** A restoration stopped before anything was replaced; message is shown as is. */
export class RestoreError extends Error {
  override readonly name = 'RestoreError';
}

export const RESTORE_MESSAGES = {
  copyFailed: "Impossible de copier l'état actuel dans le dossier Potager. Rien n'a été changé.",
} as const;

export interface RestoreDeps {
  store: DataStore;
  sync: FolderSync;
  appVersion: string;
  /** Hands a file to the user (export, copy before restoring without a folder). */
  download: (fileName: string, text: string) => void;
  now?: () => number;
}

export interface RestoreResult {
  /** Where the copy of the previous state went: a path in the folder, or a downloaded file name. */
  safetyCopy: string;
  downloaded: boolean;
}

/** The current data, as a potager.json file. */
export async function exportText(store: DataStore, appVersion: string): Promise<string> {
  const { data, changedAt } = await store.snapshotWithDate();
  return serialize(data, changedAt, appVersion);
}

/** "potager-2026-12-01.json". */
export function exportFileName(now: number, suffix = ''): string {
  return `potager-${localDate(now)}${suffix}.json`;
}

/**
 * Replaces all the data with a copy (R14). Checks the copy first, then always keeps a copy
 * of the current state: in "sauvegardes" when a folder is in use, otherwise as a download.
 * Throws FileFormatError (bad copy) or RestoreError (no copy of the current state): nothing replaced.
 */
export async function restoreCopy(text: string, deps: RestoreDeps): Promise<RestoreResult> {
  const now = deps.now ?? Date.now;
  const copy = parse(text);

  const result = await keepCurrentState(deps, 'avant-restauration');
  await deps.store.replaceAll(copy.data, { changedAt: now(), notify: true });
  await deps.sync.saveNow();
  return result;
}

/**
 * Keeps a copy of the current state: in "sauvegardes" when a folder is in use, otherwise as a
 * download. Throws RestoreError when the folder refuses it.
 */
export async function keepCurrentState(deps: RestoreDeps, kind: 'avant-restauration' | 'avant-import'): Promise<RestoreResult> {
  if (deps.sync.currentFolder()) {
    let path: string | null;
    try {
      path = await deps.sync.writeSafetyCopy(kind);
    } catch {
      path = null;
    }
    if (!path) throw new RestoreError(RESTORE_MESSAGES.copyFailed);
    return { safetyCopy: path, downloaded: false };
  } else {
    const fileName = exportFileName((deps.now ?? Date.now)(), `-${kind}`);
    deps.download(fileName, await exportText(deps.store, deps.appVersion));
    return { safetyCopy: fileName, downloaded: true };
  }
}
