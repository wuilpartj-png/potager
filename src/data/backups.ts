import { BACKUP_FOLDER, type Folder } from './folder.ts';

/**
 * Copies kept in the "sauvegardes" subfolder of the Potager folder.
 *
 * - Weekly copies: "potager-2026-12-07.json", the first save of each week (Monday to Sunday).
 *   Only the most recent ones are kept (8 by default).
 * - Safety copies: "potager-2026-12-01-1402-avant-restauration.json", written before data is
 *   replaced. The app never deletes them.
 */
export type SafetyCopyKind =
  /** R14: the state before a restoration. */
  | 'avant-restauration'
  /** The state before an Excel import. */
  | 'avant-import'
  /** The file of the folder, before the browser data replaced it. */
  | 'avant-remplacement'
  /** The browser data not yet saved, before the file of the folder replaced it. */
  | 'navigateur'
  /** An unreadable potager.json, set aside. */
  | 'illisible';

const SAFETY_KINDS: readonly SafetyCopyKind[] = ['avant-restauration', 'avant-import', 'avant-remplacement', 'navigateur', 'illisible'];

const WEEKLY_NAME = /^potager-(\d{4})-(\d{2})-(\d{2})\.json$/;
const SAFETY_NAME = /^potager-(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})-([a-z-]+)\.json$/;

export interface BackupCopy {
  /** Path in the Potager folder: "sauvegardes/potager-2026-12-07.json". */
  path: string;
  kind: 'weekly' | SafetyCopyKind;
  /** Date in the name, local time, in milliseconds. */
  date: number;
}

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

/** Monday 00:00 of the week of `now`, local time. */
export function startOfWeek(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

/** Every copy of the "sauvegardes" folder, most recent first. Other files are ignored. */
export async function listBackups(folder: Folder): Promise<BackupCopy[]> {
  const copies: BackupCopy[] = [];
  for (const name of await folder.list(BACKUP_FOLDER)) {
    const path = `${BACKUP_FOLDER}/${name}`;
    const weekly = WEEKLY_NAME.exec(name);
    if (weekly) {
      copies.push({ path, kind: 'weekly', date: localTime(weekly, 0, 0) });
      continue;
    }
    const safety = SAFETY_NAME.exec(name);
    const kind = safety?.[6] as SafetyCopyKind | undefined;
    if (safety && kind && SAFETY_KINDS.includes(kind)) {
      copies.push({ path, kind, date: localTime(safety, Number(safety[4]), Number(safety[5])) });
    }
  }
  return copies.sort((a, b) => b.date - a.date || b.path.localeCompare(a.path));
}

/**
 * Writes this week's copy if there is none yet, then keeps only the `keep` most recent
 * weekly copies. Returns the path written, or null.
 */
export async function writeWeeklyBackup(folder: Folder, text: string, now: number, keep: number): Promise<string | null> {
  const weekly = (await listBackups(folder)).filter((copy) => copy.kind === 'weekly');
  if (weekly.some((copy) => copy.date >= startOfWeek(now))) return null;

  const path = `${BACKUP_FOLDER}/potager-${localDate(now)}.json`;
  await folder.write(path, text);
  const kept = Math.max(1, keep) - 1; // the new copy counts
  for (const old of weekly.slice(kept)) await folder.remove(old.path);
  return path;
}

function localTime(match: RegExpExecArray, hours: number, minutes: number): number {
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), hours, minutes).getTime();
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}
