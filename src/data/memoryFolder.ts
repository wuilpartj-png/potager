import type { Folder } from './folder.ts';

/** A folder kept in memory, for the tests. */
export class MemoryFolder implements Folder {
  readonly files = new Map<string, string>();
  writes = 0;
  /** When set, every read or write fails with this error. */
  failWith: Error | null = null;

  constructor(readonly name = 'Potager') {}

  async read(path: string): Promise<string | null> {
    this.check();
    return this.files.get(path) ?? null;
  }

  async write(path: string, text: string): Promise<void> {
    this.check();
    this.writes++;
    this.files.set(path, text);
  }

  /** Binary files (background picture), apart from the text files. */
  readonly blobs = new Map<string, Blob>();

  async readFile(path: string): Promise<Blob | null> {
    this.check();
    return this.blobs.get(path) ?? null;
  }

  async writeFile(path: string, content: Blob): Promise<void> {
    this.check();
    this.blobs.set(path, content);
  }

  async list(subfolder: string): Promise<string[]> {
    this.check();
    const prefix = `${subfolder}/`;
    return [...this.files.keys()].filter((p) => p.startsWith(prefix)).map((p) => p.slice(prefix.length));
  }

  async remove(path: string): Promise<void> {
    this.check();
    this.files.delete(path);
  }

  private check(): void {
    if (this.failWith) throw this.failWith;
  }
}
