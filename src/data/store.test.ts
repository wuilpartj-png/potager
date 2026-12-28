import 'fake-indexeddb/auto';
import { Dexie } from 'dexie';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { defaultCatalog } from '../domain/catalog.ts';
import { PotagerDatabase } from './db.ts';
import { DATA_TABLES, countRows, emptySnapshot } from './schema.ts';
import { DataStore } from './store.ts';
import { sampleSnapshot } from './testData.ts';

let db: PotagerDatabase;
let clock: number;
let store: DataStore;

beforeEach(() => {
  db = new PotagerDatabase(`test-${crypto.randomUUID()}`);
  clock = 5_000;
  store = new DataStore(db, () => clock);
});

afterEach(async () => {
  await db.delete();
});

describe('PotagerDatabase', () => {
  it('has one table per object of the data model, plus browser-only values', () => {
    expect(db.tables.map((t) => t.name).sort()).toEqual([...DATA_TABLES, 'local'].sort());
  });

  it('gives empty notes to the species of a version 1 browser', async () => {
    const name = `test-${crypto.randomUUID()}`;
    const old = new Dexie(name);
    old.version(1).stores({ species: 'id, familyId' });
    await old.table('species').put({ id: 'sp-1', updatedAt: 1, name: 'Tomate', familyId: 'f' });
    old.close();

    const upgraded = new PotagerDatabase(name);
    expect(await upgraded.species.get('sp-1')).toMatchObject({ name: 'Tomate', notes: '' });
    await upgraded.delete();
  });

  it('keeps every value of a version 7 species, with the advised periods (lot S)', async () => {
    const name = `test-${crypto.randomUUID()}`;
    const leek = { id: 'species-leek', updatedAt: 3, name: 'Poireau', familyId: 'f', notes: 'Mes notes', plantSpacing: 15, rowSpacing: 35, spacingSource: 'Moi' };
    const old = new Dexie(name);
    old.version(7).stores({ species: 'id, familyId', harvests: 'id, plantingId, harvestedOn' });
    await old.table('species').put(leek);
    await old.table('harvests').put({ id: 'h1', updatedAt: 4, quantity: 2 });
    old.close();

    const upgraded = new PotagerDatabase(name);
    expect(await upgraded.species.get('species-leek')).toEqual({ ...leek, periods: null });
    expect(await upgraded.harvests.get('h1')).toEqual({ id: 'h1', updatedAt: 4, quantity: 2 });
    await upgraded.delete();
  });

  it('gives a place, a container and "to transplant" to the sowing batches of a version 3 browser', async () => {
    const name = `test-${crypto.randomUUID()}`;
    const old = new Dexie(name);
    old.version(3).stores({ sowingBatches: 'id, varietyId, sownOn' });
    await old.table('sowingBatches').put({ id: 'lot-1', updatedAt: 1, varietyId: 'v', sownOn: '2026-03-01', place: 'pots', seedsSown: 6 });
    old.close();

    const upgraded = new PotagerDatabase(name);
    expect(await upgraded.sowingBatches.get('lot-1')).toMatchObject({ place: 'indoors', container: 'pots', toTransplant: true });
    await upgraded.delete();
  });

  it('gives no opened season to the preferences of a version 4 browser', async () => {
    const name = `test-${crypto.randomUUID()}`;
    const old = new Dexie(name);
    old.version(4).stores({ settings: 'id' });
    await old.table('settings').put({ id: 'preferences', updatedAt: 1, defaultUnit: 'pieces', frostEnd: '05-15', weeklyBackup: true, backupsToKeep: 8 });
    old.close();

    const upgraded = new PotagerDatabase(name);
    expect(await upgraded.settings.get('preferences')).toMatchObject({ defaultUnit: 'pieces', openedSeason: null });
    await upgraded.delete();
  });
});

describe('DataStore', () => {
  it('starts empty, with no change recorded', async () => {
    expect(countRows(await store.snapshot())).toBe(0);
    expect(await store.lastChangeAt()).toBe(0);
  });

  it('replaces all the data and reads it back', async () => {
    const sample = sampleSnapshot();
    await store.replaceAll(sample, { changedAt: 1_234, notify: false });
    expect(await store.snapshot()).toEqual(sample);
    expect(await store.lastChangeAt()).toBe(1_234);

    await store.replaceAll(emptySnapshot(), { changedAt: 2_000, notify: false });
    expect(countRows(await store.snapshot())).toBe(0);
  });

  it('records the date of each change and tells the listeners', async () => {
    let calls = 0;
    const unsubscribe = store.onChange(() => calls++);

    clock = 7_000;
    await store.updatePreferences({ defaultUnit: 'pieces' });
    expect(await store.lastChangeAt()).toBe(7_000);
    expect(calls).toBe(1);

    const prefs = await store.getPreferences();
    expect(prefs.defaultUnit).toBe('pieces');
    expect(prefs.frostEnd).toBe('05-15');
    expect(prefs.updatedAt).toBe(7_000);

    unsubscribe();
    await store.updatePreferences({ defaultUnit: 'kg' });
    expect(calls).toBe(1);
  });

  it('only tells the listeners about a replacement when asked', async () => {
    let calls = 0;
    store.onChange(() => calls++);
    await store.replaceAll(sampleSnapshot(), { changedAt: 1, notify: false });
    expect(calls).toBe(0);
    await store.replaceAll(sampleSnapshot(), { changedAt: 2, notify: true });
    expect(calls).toBe(1);
  });

  it('keeps browser-only values out of the garden data', async () => {
    await store.setLocal('folderName', 'Potager');
    expect(await store.getLocal('folderName')).toBe('Potager');
    expect(Object.keys(await store.snapshot())).not.toContain('local');
    await store.deleteLocal('folderName');
    expect(await store.getLocal('folderName')).toBeUndefined();
  });

  it('adds the starting catalogue without counting it as a change', async () => {
    const catalog = defaultCatalog();
    const withDefaults = new DataStore(db, () => clock, catalog);
    let calls = 0;
    withDefaults.onChange(() => calls++);

    await withDefaults.ensureDefaults();
    await withDefaults.ensureDefaults(); // no duplicate
    const snapshot = await withDefaults.snapshot();
    expect(snapshot.families).toHaveLength(catalog.families.length);
    expect(snapshot.species).toHaveLength(catalog.species.length);
    expect(await withDefaults.lastChangeAt()).toBe(0);
    expect(calls).toBe(0);
  });

  it('keeps the changes of the user, and only adds what is missing from the starting catalogue', async () => {
    const catalog = defaultCatalog();
    const withDefaults = new DataStore(db, () => clock, catalog);

    // A potager.json or a copy written by lot 1: no family yet.
    await withDefaults.replaceAll(emptySnapshot(), { changedAt: 2_000, notify: false });
    expect(await db.families.count()).toBe(catalog.families.length);
    expect(await withDefaults.lastChangeAt()).toBe(2_000);

    // The user changed a delay; an older version did not have the chervil yet.
    await db.families.update('family-brassicaceae', { returnYears: 6 });
    await db.species.delete('species-chervil');
    await withDefaults.ensureDefaults();
    expect((await db.families.get('family-brassicaceae'))?.returnYears).toBe(6);
    expect(await db.species.get('species-chervil')).toBeDefined();
    expect(await db.species.count()).toBe(catalog.species.length);
    expect(await withDefaults.lastChangeAt()).toBe(2_000);
  });

  it('does not record a change when the transaction fails', async () => {
    await expect(
      store.commit([db.settings], async () => {
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
    expect(await store.lastChangeAt()).toBe(0);
  });
});
