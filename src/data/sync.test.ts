import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { defaultCatalog } from '../domain/catalog.ts';
import { PotagerDatabase } from './db.ts';
import { parse, serialize } from './fileFormat.ts';
import { DATA_FILE } from './folder.ts';
import { MemoryFolder } from './memoryFolder.ts';
import { emptySnapshot } from './schema.ts';
import { DataStore } from './store.ts';
import { FolderSync, MESSAGES } from './sync.ts';
import { sampleSnapshot } from './testData.ts';

const DELAY = 30;
let db: PotagerDatabase;
let store: DataStore;
let sync: FolderSync;
let folder: MemoryFolder;

beforeEach(() => {
  db = new PotagerDatabase(`test-${crypto.randomUUID()}`);
  store = new DataStore(db);
  sync = new FolderSync(store, { appVersion: 'test', delayMs: DELAY, retryMs: DELAY });
  folder = new MemoryFolder();
});

afterEach(async () => {
  await sync.setDisconnected('no-folder');
  await db.delete();
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function fileData() {
  const text = folder.files.get(DATA_FILE);
  if (text === undefined) throw new Error('no potager.json');
  return parse(text);
}

function backups(): string[] {
  return [...folder.files.keys()].filter((p) => p.startsWith('sauvegardes/'));
}

describe('FolderSync', () => {
  it('creates potager.json in an empty folder', async () => {
    await store.replaceAll(sampleSnapshot(), { changedAt: 1_000, notify: false });
    await sync.connect(folder);

    expect(fileData()).toMatchObject({ changedAt: 1_000, data: sampleSnapshot() });
    expect(sync.getStatus()).toMatchObject({ mode: 'connected', folderName: 'Potager', pending: false });
    expect(sync.getStatus().fileSize).toBeGreaterThan(0);
  });

  it('says it is saving while it writes the file, then gives the time of the save (lot H)', async () => {
    let now = 1_000;
    sync = new FolderSync(store, { appVersion: 'test', delayMs: DELAY, now: () => now });
    await sync.connect(folder);
    now = 5_000;
    const seen: boolean[] = [];
    const unsubscribe = sync.subscribe(() => seen.push(sync.getStatus().saving));
    const saving = sync.saveNow();
    expect(sync.getStatus().saving).toBe(true);
    await saving;
    unsubscribe();
    expect(seen[0]).toBe(true);
    expect(sync.getStatus()).toMatchObject({ saving: false, lastSavedAt: 5_000 });
  });

  it('writes a change to the file a few seconds later, once for several quick changes', async () => {
    await sync.connect(folder);
    const writesAfterConnect = folder.writes;

    await store.updatePreferences({ defaultUnit: 'pieces' });
    await store.updatePreferences({ frostEnd: '05-20' });
    expect(sync.getStatus().pending).toBe(true);
    expect(fileData().data.settings).toEqual([]);

    await wait(DELAY * 4);
    expect(folder.writes).toBe(writesAfterConnect + 1);
    expect(fileData().data.settings[0]).toMatchObject({ defaultUnit: 'pieces', frostEnd: '05-20' });
    expect(sync.getStatus().pending).toBe(false);
  });

  it('loads the file when it is newer than the browser data', async () => {
    folder.files.set(DATA_FILE, serialize(sampleSnapshot(), 9_000, 'other-pc'));
    await store.replaceAll(emptySnapshot(), { changedAt: 1_000, notify: false });

    await sync.connect(folder);

    expect(await store.snapshot()).toEqual(sampleSnapshot());
    expect(await store.lastChangeAt()).toBe(9_000);
    expect(folder.writes).toBe(0);
    expect(backups()).toEqual([]);
  });

  it('lets the file of the folder win over the starting catalogue of a new browser', async () => {
    const newStore = new DataStore(db, Date.now, defaultCatalog());
    const newSync = new FolderSync(newStore, { appVersion: 'test', delayMs: DELAY, retryMs: DELAY });
    await newStore.ensureDefaults();
    folder.files.set(DATA_FILE, serialize(sampleSnapshot(), 9_000, 'other-pc'));

    await newSync.connect(folder);

    const sample = sampleSnapshot();
    const snapshot = await newStore.snapshot();
    expect(snapshot.families).toEqual(expect.arrayContaining(sample.families));
    expect(snapshot.varieties).toEqual(sample.varieties);
    expect(snapshot.plantings).toEqual(sample.plantings);
    expect(snapshot.harvests).toEqual(sample.harvests);
    expect(await newStore.lastChangeAt()).toBe(9_000);
    expect(folder.writes).toBe(0);
    expect(backups()).toEqual([]);
    await newSync.setDisconnected('no-folder');
  });

  it('keeps unsaved browser changes aside before loading a newer file', async () => {
    await sync.connect(folder); // browser and file in step
    await sync.setDisconnected('needs-permission', 'Potager');
    await store.updatePreferences({ defaultUnit: 'g' }); // not written: no access to the folder
    folder.files.set(DATA_FILE, serialize(sampleSnapshot(), Date.now() + 60_000, 'other-pc'));

    await sync.connect(folder);

    expect(await store.snapshot()).toEqual(sampleSnapshot());
    const [copy] = backups();
    expect(copy).toMatch(/^sauvegardes\/potager-\d{4}-\d{2}-\d{2}-\d{4}-navigateur\.json$/);
    expect(parse(folder.files.get(copy!)!).data.settings[0]?.defaultUnit).toBe('g');
  });

  it('updates the file when the browser data is newer, keeping the old file aside', async () => {
    folder.files.set(DATA_FILE, serialize(sampleSnapshot(), 1_000, 'old'));
    await store.replaceAll(emptySnapshot(), { changedAt: 5_000, notify: false });

    await sync.connect(folder);

    expect(fileData()).toMatchObject({ changedAt: 5_000, data: emptySnapshot() });
    const [copy] = backups();
    expect(copy).toMatch(/-avant-remplacement\.json$/);
    expect(parse(folder.files.get(copy!)!).data).toEqual(sampleSnapshot());
  });

  it('updates its own file without a copy when the app closed before writing', async () => {
    await sync.connect(folder);
    await sync.setDisconnected('needs-permission', 'Potager'); // the app closes before the write
    await store.updatePreferences({ defaultUnit: 'g' });

    await sync.connect(folder);

    expect(fileData().data.settings[0]?.defaultUnit).toBe('g');
    expect(backups()).toEqual([]);
  });

  it('does nothing when file and browser are in step', async () => {
    folder.files.set(DATA_FILE, serialize(emptySnapshot(), 2_000, 'test'));
    await store.replaceAll(emptySnapshot(), { changedAt: 2_000, notify: false });
    await sync.connect(folder);
    expect(folder.writes).toBe(0);
    expect(sync.getStatus()).toMatchObject({ mode: 'connected', pending: false });
  });

  it('sets an unreadable file aside instead of losing it', async () => {
    folder.files.set(DATA_FILE, 'not json');
    await sync.connect(folder);
    const [copy] = backups();
    expect(copy).toMatch(/-illisible\.json$/);
    expect(folder.files.get(copy!)).toBe('not json');
    expect(fileData().data).toEqual(emptySnapshot());
  });

  it('shows an error when the folder cannot be written, then tries again', async () => {
    await sync.connect(folder);
    folder.failWith = new Error('drive stopped');
    await store.updatePreferences({ defaultUnit: 'g' });
    await wait(DELAY * 3);
    expect(sync.getStatus()).toMatchObject({ mode: 'error', message: MESSAGES.write, pending: true });

    folder.failWith = null;
    await wait(DELAY * 4);
    expect(sync.getStatus()).toMatchObject({ mode: 'connected', message: null, pending: false });
    expect(fileData().data.settings[0]?.defaultUnit).toBe('g');
  });

  it('never writes before having read the file of the folder', async () => {
    folder.files.set(DATA_FILE, serialize(sampleSnapshot(), Date.now() + 60_000, 'other-pc'));
    folder.failWith = new Error('drive not started');
    await sync.connect(folder);
    expect(sync.getStatus()).toMatchObject({ mode: 'error', message: MESSAGES.read });

    await store.updatePreferences({ defaultUnit: 'g' });
    folder.failWith = null;
    await wait(DELAY * 4);

    // The newer file won; the browser change was kept aside.
    expect(await store.snapshot()).toEqual(sampleSnapshot());
    expect(backups().some((p) => p.endsWith('-navigateur.json'))).toBe(true);
  });

  it('says when there is no folder (R17)', async () => {
    await store.updatePreferences({ defaultUnit: 'g' });
    await sync.setDisconnected('no-folder');
    expect(sync.getStatus()).toMatchObject({ mode: 'no-folder', folderName: null, pending: true });
  });
});
