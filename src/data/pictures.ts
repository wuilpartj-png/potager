import type { Folder } from './folder.ts';
import type { DataStore } from './store.ts';

/**
 * The background picture of the plan: a file next to potager.json in the Potager folder
 * ("fond-de-plan-2026-12-01-1430.jpg"), and a copy in the browser (fast, and works without
 * a folder, R17). potager.json only holds its name.
 * Each import gets a new name, so a browser never shows an old picture under the same name.
 * Old pictures stay in the folder: undoing an import brings the previous one back.
 */

const LOCAL_PREFIX = 'picture:';

export function pictureFileName(now: number): string {
  const d = new Date(now);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `fond-de-plan-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.jpg`;
}

interface StoredPicture {
  type: string;
  bytes: ArrayBuffer;
}

export class PictureStore {
  constructor(
    private readonly store: DataStore,
    private readonly folder: () => Folder | null,
  ) {}

  /** Keeps the picture in the browser, and writes it in the folder when there is one. */
  async save(name: string, blob: Blob): Promise<{ inFolder: boolean }> {
    const stored: StoredPicture = { type: blob.type, bytes: await blob.arrayBuffer() };
    await this.store.setLocal(LOCAL_PREFIX + name, stored);
    return { inFolder: await this.writeToFolder(name, blob) };
  }

  /** The picture, from the browser, or else from the folder (another PC put it there). */
  async load(name: string): Promise<Blob | null> {
    const stored = await this.store.getLocal(LOCAL_PREFIX + name);
    if (isStoredPicture(stored)) return new Blob([stored.bytes], { type: stored.type });
    const folder = this.folder();
    const blob = folder ? await folder.readFile(name).catch(() => null) : null;
    if (blob) {
      await this.store.setLocal(LOCAL_PREFIX + name, { type: blob.type || 'image/jpeg', bytes: await blob.arrayBuffer() });
    }
    return blob;
  }

  /** Once a folder is connected: writes the picture there if it only exists in this browser. */
  async copyToFolder(name: string): Promise<void> {
    const folder = this.folder();
    if (!folder || (await folder.readFile(name).catch(() => null))) return;
    const stored = await this.store.getLocal(LOCAL_PREFIX + name);
    if (isStoredPicture(stored)) await this.writeToFolder(name, new Blob([stored.bytes], { type: stored.type }));
  }

  private async writeToFolder(name: string, blob: Blob): Promise<boolean> {
    const folder = this.folder();
    if (!folder) return false;
    try {
      await folder.writeFile(name, blob);
      return true;
    } catch {
      return false; // kept in the browser; copyToFolder() tries again at the next connection
    }
  }
}

function isStoredPicture(value: unknown): value is StoredPicture {
  return typeof value === 'object' && value !== null && (value as StoredPicture).bytes instanceof ArrayBuffer;
}
