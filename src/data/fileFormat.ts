import { FILE_MIGRATIONS } from './migrations.ts';
import { DATA_TABLES, emptySnapshot, type Snapshot } from './schema.ts';

/**
 * Format of potager.json and of the backup copies.
 *
 * {
 *   "app": "mon-potager",
 *   "formatVersion": 8,
 *   "changedAt": "2026-12-01T14:02:00.000Z",
 *   "appVersion": "0.2.0",
 *   "data": { "terrain": [...], "decor": [...], ..., "settings": [...] }
 * }
 *
 * The format is versioned: a file written by an older version is migrated step by step
 * (MIGRATIONS), so that V2 reads the data of V1. A file from a newer version is refused.
 */

export const FILE_APP_ID = 'mon-potager';
export const CURRENT_FORMAT_VERSION = 8;
/** Far above a real garden (a few hundred kilobytes); protects against a wrong file. */
export const MAX_FILE_BYTES = 20 * 1024 * 1024;

export interface PotagerFile {
  app: typeof FILE_APP_ID;
  formatVersion: number;
  /** Date of the last change contained in the file (not of the writing): compared at startup. */
  changedAt: string;
  appVersion: string;
  data: Snapshot;
}

export interface ParsedFile {
  /** Date of the last change contained in the file, in milliseconds. */
  changedAt: number;
  /** Version the file was written with, before migration. */
  formatVersion: number;
  data: Snapshot;
}

/** Turns the data of version n into the data of version n + 1. */
export type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

/**
 * Key: the version migrated from (src/data/migrations.ts).
 * 1 → 2 (lot 2): species get notes. 2 → 3 (lot 3): placed background, more decor kinds,
 * rectangular gardens. 3 → 4 (lot 4): a sowing batch gets a place, a container and "to transplant".
 * 4 → 5 (lot 6b): the preferences get the season opened ahead of time. 5 → 6 (lot P1): fences.
 * 6 → 7 (lot P2): spacing of the species, places of the plants on a bed.
 * 7 → 8 (lot S): periods of a species changed by the gardener.
 */
export const MIGRATIONS: Readonly<Record<number, Migration>> = FILE_MIGRATIONS;

/** An import refused; message is shown as is to the user. */
export class FileFormatError extends Error {
  override readonly name = 'FileFormatError';
}

export const MESSAGES = {
  notOurs: "Ce fichier n'est pas une copie de Mon potager.",
  tooBig: 'Ce fichier est trop gros pour être une copie de Mon potager.',
  newer: "Cette copie vient d'une version plus récente de l'appli. Mets l'appli à jour, puis réessaie.",
  damaged: 'Cette copie est abîmée : une partie des données est illisible.',
} as const;

export function serialize(data: Snapshot, changedAt: number, appVersion: string): string {
  const file: PotagerFile = {
    app: FILE_APP_ID,
    formatVersion: CURRENT_FORMAT_VERSION,
    changedAt: new Date(changedAt).toISOString(),
    appVersion,
    data,
  };
  // Indented: the file stays readable if someone opens it.
  return JSON.stringify(file, null, 2);
}

export interface ParseOptions {
  migrations?: Readonly<Record<number, Migration>>;
  /** Only changed by the tests, to check the migration path. */
  currentVersion?: number;
}

/** Checks and reads a potager.json or a backup copy. Throws FileFormatError when refused. */
export function parse(text: string, options: ParseOptions = {}): ParsedFile {
  const { migrations = MIGRATIONS, currentVersion = CURRENT_FORMAT_VERSION } = options;
  if (text.length > MAX_FILE_BYTES) throw new FileFormatError(MESSAGES.tooBig);

  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    throw new FileFormatError(MESSAGES.notOurs);
  }
  if (!isObject(file) || file.app !== FILE_APP_ID) throw new FileFormatError(MESSAGES.notOurs);

  const { formatVersion, changedAt } = file;
  if (typeof formatVersion !== 'number' || !Number.isInteger(formatVersion) || formatVersion < 1) {
    throw new FileFormatError(MESSAGES.damaged);
  }
  if (formatVersion > currentVersion) throw new FileFormatError(MESSAGES.newer);

  const changedAtMs = typeof changedAt === 'string' ? Date.parse(changedAt) : NaN;
  if (!Number.isFinite(changedAtMs)) throw new FileFormatError(MESSAGES.damaged);

  if (!isObject(file.data)) throw new FileFormatError(MESSAGES.damaged);
  let data = file.data;
  for (let version = formatVersion; version < currentVersion; version++) {
    const migrate = migrations[version];
    if (!migrate) throw new FileFormatError(MESSAGES.damaged);
    data = migrate(data);
  }

  return { changedAt: changedAtMs, formatVersion, data: checkTables(data) };
}

/** Keeps the known tables (missing ones are empty), and checks each record has an id and a date. */
function checkTables(data: Record<string, unknown>): Snapshot {
  const snapshot = emptySnapshot();
  for (const name of DATA_TABLES) {
    const rows = data[name];
    if (rows === undefined) continue;
    if (!Array.isArray(rows)) throw new FileFormatError(MESSAGES.damaged);
    const ids = new Set<string>();
    for (const row of rows) {
      if (
        !isObject(row) ||
        typeof row.id !== 'string' ||
        row.id.length === 0 ||
        row.id.length > 100 ||
        typeof row.updatedAt !== 'number' ||
        !Number.isFinite(row.updatedAt) ||
        ids.has(row.id)
      ) {
        throw new FileFormatError(MESSAGES.damaged);
      }
      ids.add(row.id);
    }
    (snapshot as Record<string, unknown[]>)[name] = rows;
  }
  return snapshot;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
