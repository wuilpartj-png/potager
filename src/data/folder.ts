/**
 * The "Potager" folder, chosen by the user in their Google Drive.
 * The sync only knows this small interface, so the tests can use a folder in memory.
 * Paths are a file name, or one subfolder and a file name: "sauvegardes/potager-2026-12-07.json".
 */
export interface Folder {
  readonly name: string;
  /** Text of the file, or null if it does not exist. */
  read(path: string): Promise<string | null>;
  /** Creates or replaces the file (and its subfolder). */
  write(path: string, text: string): Promise<void>;
  /** A binary file (the background picture), or null if it does not exist. */
  readFile(path: string): Promise<Blob | null>;
  writeFile(path: string, content: Blob): Promise<void>;
  /** File names in a subfolder; empty if the subfolder does not exist. */
  list(subfolder: string): Promise<string[]>;
  remove(path: string): Promise<void>;
}

export const DATA_FILE = 'potager.json';
export const BACKUP_FOLDER = 'sauvegardes';

/** A folder of the PC, through the File System Access API of Chrome and Edge. */
export class BrowserFolder implements Folder {
  constructor(readonly handle: FileSystemDirectoryHandle) {}

  get name(): string {
    return this.handle.name;
  }

  async read(path: string): Promise<string | null> {
    const file = await this.fileHandle(path, false);
    return file ? (await file.getFile()).text() : null;
  }

  async readFile(path: string): Promise<Blob | null> {
    const file = await this.fileHandle(path, false);
    return file ? file.getFile() : null;
  }

  writeFile(path: string, content: Blob): Promise<void> {
    return this.write(path, content);
  }

  async write(path: string, text: string | Blob): Promise<void> {
    const file = await this.fileHandle(path, true);
    if (!file) throw new Error(`Cannot create ${path}`);
    const stream = await file.createWritable();
    try {
      await stream.write(text);
      await stream.close();
    } catch (error) {
      await stream.abort().catch(() => {});
      throw error;
    }
  }

  async list(subfolder: string): Promise<string[]> {
    const dir = await this.subfolder(subfolder, false);
    if (!dir) return [];
    const names: string[] = [];
    for await (const name of dir.keys()) names.push(name);
    return names;
  }

  async remove(path: string): Promise<void> {
    const [dirName, fileName] = split(path);
    const dir = dirName ? await this.subfolder(dirName, false) : this.handle;
    await dir?.removeEntry(fileName).catch(ignoreNotFound);
  }

  private async fileHandle(path: string, create: boolean): Promise<FileSystemFileHandle | null> {
    const [dirName, fileName] = split(path);
    const dir = dirName ? await this.subfolder(dirName, create) : this.handle;
    if (!dir) return null;
    try {
      return await dir.getFileHandle(fileName, { create });
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  }

  private async subfolder(name: string, create: boolean): Promise<FileSystemDirectoryHandle | null> {
    try {
      return await this.handle.getDirectoryHandle(name, { create });
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  }
}

function split(path: string): [dir: string | null, file: string] {
  const parts = path.split('/');
  if (parts.length === 1) return [null, parts[0]!];
  if (parts.length === 2) return [parts[0]!, parts[1]!];
  throw new Error(`Unsupported path ${path}`);
}

function isNotFound(error: unknown): boolean {
  return error instanceof DOMException && (error.name === 'NotFoundError' || error.name === 'TypeMismatchError');
}

function ignoreNotFound(error: unknown): void {
  if (!isNotFound(error)) throw error;
}

/** True when the browser can write in a folder of the PC (Chrome and Edge on a computer). */
export function folderAccessAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

/** Opens the folder picker. Null when the user closes it. */
export async function pickFolder(): Promise<FileSystemDirectoryHandle | null> {
  try {
    return (await window.showDirectoryPicker?.({ id: 'potager', mode: 'readwrite' })) ?? null;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return null;
    throw error;
  }
}

/** Write permission on the folder; with request, asks the user (needs a click). */
export async function folderPermission(
  handle: FileSystemDirectoryHandle,
  request: boolean,
): Promise<PermissionState> {
  const descriptor = { mode: 'readwrite' } as const;
  if ((await handle.queryPermission(descriptor)) === 'granted') return 'granted';
  return request ? handle.requestPermission(descriptor) : 'prompt';
}

export function isDirectoryHandle(value: unknown): value is FileSystemDirectoryHandle {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as FileSystemHandle).kind === 'directory' &&
    typeof (value as FileSystemHandle).queryPermission === 'function'
  );
}
