import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PotagerDatabase } from './db.ts';
import { MemoryFolder } from './memoryFolder.ts';
import { PictureStore, pictureFileName } from './pictures.ts';
import { DataStore } from './store.ts';

let db: PotagerDatabase;
let store: DataStore;
let folder: MemoryFolder | null;
let pictures: PictureStore;
const picture = () => new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/jpeg' });

beforeEach(() => {
  db = new PotagerDatabase(`test-${crypto.randomUUID()}`);
  store = new DataStore(db);
  folder = new MemoryFolder();
  pictures = new PictureStore(store, () => folder);
});

afterEach(async () => {
  await db.delete();
});

describe('background pictures', () => {
  it('gets a new dated name at each import', () => {
    expect(pictureFileName(new Date(2026, 11, 1, 14, 2).getTime())).toBe('fond-de-plan-2026-12-01-1402.jpg');
  });

  it('keeps the picture in the browser and in the folder', async () => {
    expect(await pictures.save('fond.jpg', picture())).toEqual({ inFolder: true });
    expect(folder?.blobs.has('fond.jpg')).toBe(true);
    const loaded = await pictures.load('fond.jpg');
    expect(new Uint8Array(await loaded!.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3, 4]));
  });

  it('works without a folder, then copies the picture once a folder is chosen (R17)', async () => {
    folder = null;
    expect(await pictures.save('fond.jpg', picture())).toEqual({ inFolder: false });
    folder = new MemoryFolder();
    await pictures.copyToFolder('fond.jpg');
    expect(folder.blobs.has('fond.jpg')).toBe(true);
  });

  it('reads a picture put in the folder by another PC, and keeps a copy', async () => {
    folder!.blobs.set('autre.jpg', picture());
    expect(await pictures.load('autre.jpg')).not.toBeNull();
    folder = null;
    expect(await pictures.load('autre.jpg')).not.toBeNull();
    expect(await pictures.load('absent.jpg')).toBeNull();
  });
});
