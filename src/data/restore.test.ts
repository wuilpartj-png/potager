import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PotagerDatabase } from './db.ts';
import { FileFormatError, parse, serialize } from './fileFormat.ts';
import { DATA_FILE } from './folder.ts';
import { MemoryFolder } from './memoryFolder.ts';
import { emptySnapshot } from './schema.ts';
import { DataStore } from './store.ts';
import { RESTORE_MESSAGES, RestoreError, restoreCopy, type RestoreDeps } from './restore.ts';
import { FolderSync } from './sync.ts';
import { sampleSnapshot } from './testData.ts';

let db: PotagerDatabase;
let store: DataStore;
let sync: FolderSync;
let downloads: Array<{ fileName: string; text: string }>;
let deps: RestoreDeps;

beforeEach(async () => {
  db = new PotagerDatabase(`test-${crypto.randomUUID()}`);
  store = new DataStore(db);
  sync = new FolderSync(store, { appVersion: 'test', delayMs: 10_000 });
  downloads = [];
  deps = {
    store,
    sync,
    appVersion: 'test',
    download: (fileName, text) => downloads.push({ fileName, text }),
  };
  // Current state: the preferences were changed once.
  await store.updatePreferences({ defaultUnit: 'pieces' });
});

afterEach(async () => {
  await sync.setDisconnected('no-folder');
  await db.delete();
});

const backupText = serialize(sampleSnapshot(), 1_000, 'test');

describe('restoreCopy (R14)', () => {
  it('copies the current state into "sauvegardes" first, then restores and saves', async () => {
    const folder = new MemoryFolder();
    await sync.connect(folder);

    const result = await restoreCopy(backupText, deps);

    expect(result.downloaded).toBe(false);
    expect(result.safetyCopy).toMatch(/^sauvegardes\/potager-.*-avant-restauration\.json$/);
    const before = parse(folder.files.get(result.safetyCopy)!);
    expect(before.data.settings[0]?.defaultUnit).toBe('pieces');

    expect(await store.snapshot()).toEqual(sampleSnapshot());
    expect(parse(folder.files.get(DATA_FILE)!).data).toEqual(sampleSnapshot());
    expect(downloads).toEqual([]);
  });

  it('without a folder, hands the copy of the current state as a download', async () => {
    const result = await restoreCopy(backupText, deps);
    expect(result.downloaded).toBe(true);
    expect(downloads).toHaveLength(1);
    expect(downloads[0]!.fileName).toMatch(/^potager-\d{4}-\d{2}-\d{2}-avant-restauration\.json$/);
    expect(parse(downloads[0]!.text).data.settings[0]?.defaultUnit).toBe('pieces');
    expect(await store.snapshot()).toEqual(sampleSnapshot());
  });

  it('refuses a bad file without touching anything', async () => {
    await expect(restoreCopy('{"app":"other"}', deps)).rejects.toBeInstanceOf(FileFormatError);
    expect((await store.getPreferences()).defaultUnit).toBe('pieces');
    expect(downloads).toEqual([]);
  });

  it('stops when the copy of the current state cannot be written', async () => {
    const folder = new MemoryFolder();
    await sync.connect(folder);
    folder.failWith = new Error('drive stopped');

    await expect(restoreCopy(backupText, deps)).rejects.toThrow(new RestoreError(RESTORE_MESSAGES.copyFailed));
    expect((await store.getPreferences()).defaultUnit).toBe('pieces');
  });

  it('restores an empty copy too', async () => {
    await restoreCopy(serialize(emptySnapshot(), 1, 'test'), deps);
    expect(await store.snapshot()).toEqual(emptySnapshot());
  });
});
