import type { Table } from 'dexie';
import { PREFERENCES_ID, defaultPreferences, type Preferences } from '../domain/model.ts';
import type { PotagerDatabase } from './db.ts';
import { DATA_TABLES, type Snapshot } from './schema.ts';

const LAST_CHANGE_KEY = 'lastChangeAt';

export type PreferencesPatch = Partial<Omit<Preferences, 'id' | 'updatedAt'>>;

/** Starting catalogue (src/domain/catalog.ts), with fixed ids. */
export type DefaultData = Pick<Snapshot, 'families' | 'species'>;

/**
 * The only way in and out of the garden data for the rest of the app.
 * Every change goes through commit(): one transaction, then the date of the last change
 * is recorded and the listeners (the Drive folder sync) are told.
 */
export class DataStore {
  private readonly listeners = new Set<() => void>();
  private readonly replacedListeners = new Set<() => void>();

  constructor(
    readonly db: PotagerDatabase,
    private readonly now: () => number = Date.now,
    private readonly defaults: DefaultData | null = null,
  ) {}

  /**
   * Adds what is missing from the starting catalogue (fixed ids), without touching what exists:
   * a newer app version can bring new species. It does not count as a change: a new browser
   * never looks newer than the potager.json of the folder, and the catalogue (always the same)
   * reaches the file with the next real change.
   * Note: if species can be deleted one day, the deleted default ones must be remembered,
   * or they would come back here.
   */
  async ensureDefaults(): Promise<void> {
    await this.db.transaction('rw', [this.db.families, this.db.species], () => this.fillDefaults());
  }

  /** Called after every committed change of the garden data. Returns the unsubscribe function. */
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Date of the last change of the garden data in this browser, 0 if none yet. */
  async lastChangeAt(): Promise<number> {
    const value = await this.getLocal(LAST_CHANGE_KEY);
    return typeof value === 'number' ? value : 0;
  }

  /** All the garden data, read in one transaction. */
  async snapshot(): Promise<Snapshot> {
    return this.db.transaction('r', this.db.dataTables(), async () => {
      const entries = await Promise.all(
        DATA_TABLES.map(async (name) => [name, await this.db.table(name).toArray()] as const),
      );
      return Object.fromEntries(entries) as unknown as Snapshot;
    });
  }

  /** All the garden data and the date of its last change, read together. */
  async snapshotWithDate(): Promise<{ data: Snapshot; changedAt: number }> {
    return this.db.transaction('r', [...this.db.dataTables(), this.db.local], async () => ({
      data: await this.snapshot(),
      changedAt: await this.lastChangeAt(),
    }));
  }

  /**
   * Replaces all the garden data, with the content of potager.json or of a backup.
   * changedAt becomes the date of the last change; notify tells the listeners.
   */
  async replaceAll(snapshot: Snapshot, options: { changedAt: number; notify: boolean }): Promise<void> {
    await this.db.transaction('rw', [...this.db.dataTables(), this.db.local], async () => {
      for (const name of DATA_TABLES) {
        const table = this.db.table(name);
        await table.clear();
        await table.bulkPut(snapshot[name]);
      }
      await this.fillDefaults(); // a file or a copy from an older version lacks part of the catalogue
      await this.db.local.put({ key: LAST_CHANGE_KEY, value: options.changedAt });
    });
    this.replacedListeners.forEach((listener) => listener());
    if (options.notify) this.emit();
  }

  /** Called after replaceAll(): an undo history no longer applies. */
  onReplaced(listener: () => void): () => void {
    this.replacedListeners.add(listener);
    return () => this.replacedListeners.delete(listener);
  }

  /** Runs a change of the garden data in one transaction, then records and announces it. */
  async commit<T>(tables: Table[], change: (now: number) => Promise<T>): Promise<T> {
    const now = this.now();
    const result = await this.db.transaction('rw', [...tables, this.db.local], async () => {
      const value = await change(now);
      await this.db.local.put({ key: LAST_CHANGE_KEY, value: now });
      return value;
    });
    this.emit();
    return result;
  }

  async getPreferences(): Promise<Preferences> {
    // Defaults first: a field added later is never missing.
    const prefs = { ...defaultPreferences(), ...(await this.db.settings.get(PREFERENCES_ID)) };
    // A damaged file must not open a strange season (R15).
    if (prefs.openedSeason !== null && !Number.isInteger(prefs.openedSeason)) prefs.openedSeason = null;
    return prefs;
  }

  async updatePreferences(patch: PreferencesPatch): Promise<void> {
    await this.commit([this.db.settings], async (now) => {
      const current = await this.getPreferences();
      await this.db.settings.put({ ...current, ...patch, id: PREFERENCES_ID, updatedAt: now });
    });
  }

  /** Browser-only values (folder handle, save dates). Not part of the garden data. */
  async getLocal(key: string): Promise<unknown> {
    return (await this.db.local.get(key))?.value;
  }

  async setLocal(key: string, value: unknown): Promise<void> {
    await this.db.local.put({ key, value });
  }

  async deleteLocal(key: string): Promise<void> {
    await this.db.local.delete(key);
  }

  /** Inside a transaction on families and species. */
  private async fillDefaults(): Promise<void> {
    if (!this.defaults) return;
    const families = new Set(await this.db.families.toCollection().primaryKeys());
    await this.db.families.bulkAdd(this.defaults.families.filter((family) => !families.has(family.id)));
    const species = new Set(await this.db.species.toCollection().primaryKeys());
    await this.db.species.bulkAdd(this.defaults.species.filter((s) => !species.has(s.id)));
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }
}
