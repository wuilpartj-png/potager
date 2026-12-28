import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PotagerDatabase } from '../data/db.ts';
import { parse, serialize } from '../data/fileFormat.ts';
import { DATA_FILE } from '../data/folder.ts';
import { MemoryFolder } from '../data/memoryFolder.ts';
import { DataStore } from '../data/store.ts';
import { FolderSync } from '../data/sync.ts';
import { sampleSnapshot } from '../data/testData.ts';
import { showsSaveError } from './saveError.ts';

let db: PotagerDatabase;
let store: DataStore;
let sync: FolderSync;
let folder: MemoryFolder;
/** What the strip shows after each change of the status, as in NoFolderBanner. */
let shown: boolean[];

beforeEach(async () => {
  db = new PotagerDatabase(`test-${crypto.randomUUID()}`);
  store = new DataStore(db);
  sync = new FolderSync(store, { appVersion: 'test', delayMs: 60_000, retryMs: 60_000 });
  folder = new MemoryFolder();
  shown = [];
  await store.replaceAll(sampleSnapshot(), { changedAt: 1_000, notify: false });
  await sync.connect(folder);
  sync.subscribe(() => {
    // React draws after the synchronous updates: read the status in a microtask.
    queueMicrotask(() => shown.push(showsSaveError(shown.at(-1) ?? false, sync.getStatus())));
  });
});

afterEach(async () => {
  await sync.setDisconnected('no-folder');
  await db.delete();
});

/** The successive looks of the strip, repeats removed. */
const looks = () => shown.filter((s, i) => s !== shown[i - 1]);

describe('strip "la sauvegarde ne marche plus"', () => {
  it('stays through the new tries, and leaves after the first save that works', async () => {
    folder.failWith = new DOMException('gone', 'NotFoundError');
    await sync.saveNow();
    await sync.saveNow();
    await sync.saveNow();
    expect(looks().at(-1)).toBe(true);
    expect(looks().filter((s) => s)).toHaveLength(1);

    folder.failWith = null;
    await sync.saveNow();
    await Promise.resolve();
    expect(looks().at(-1)).toBe(false);
    expect(looks().filter((s) => s)).toHaveLength(1);
  });

  it('stays while another folder that fails too is tried', async () => {
    folder.failWith = new Error('disk');
    await sync.saveNow();
    const other = new MemoryFolder('Autre');
    other.failWith = new Error('disk');
    await sync.connect(other);
    expect(looks().at(-1)).toBe(true);
    expect(looks().filter((s) => s)).toHaveLength(1);
  });

  it('leaves once another folder is chosen; the file already there is kept as a copy', async () => {
    folder.failWith = new Error('disk');
    await store.updatePreferences({ frostEnd: '05-20' });
    await sync.saveNow();
    const other = new MemoryFolder('Autre');
    const old = serialize(sampleSnapshot(), 500, 'other-pc');
    other.files.set(DATA_FILE, old);
    await sync.connect(other);
    await Promise.resolve();

    expect(looks().at(-1)).toBe(false);
    expect(parse(other.files.get(DATA_FILE) ?? '').data.settings[0]).toMatchObject({ frostEnd: '05-20' });
    const copies = [...other.files].filter(([path]) => path.includes('avant-remplacement'));
    expect(copies.map(([, text]) => text)).toEqual([old]);
  });
});
