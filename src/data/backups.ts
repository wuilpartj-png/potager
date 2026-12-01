import { BACKUP_FOLDER } from './folder.ts';

/**
 * Names of the copies kept in the "sauvegardes" subfolder.
 * Safety copies: written before data is replaced, never deleted by the app.
 */
export type SafetyCopyKind =
  /** R14: the state before a restoration. */
  | 'avant-restauration'
  /** The file of the folder, before the browser data replaced it. */
  | 'avant-remplacement'
  /** The browser data not yet saved, before the file of the folder replaced it. */
  | 'navigateur'
  /** An unreadable potager.json, set aside. */
  | 'illisible';

/** "sauvegardes/potager-2026-12-01-1402-avant-restauration.json", in local time. */
export function safetyCopyPath(kind: SafetyCopyKind, now: number): string {
  const d = new Date(now);
  const time = `${pad(d.getHours())}${pad(d.getMinutes())}`;
  return `${BACKUP_FOLDER}/potager-${localDate(now)}-${time}-${kind}.json`;
}

/** "2026-12-01", in local time. */
export function localDate(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}
