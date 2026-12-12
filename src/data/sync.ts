import { safetyCopyPath, type SafetyCopyKind } from './backups.ts';
import { FileFormatError, parse, serialize } from './fileFormat.ts';
import { DATA_FILE, type Folder } from './folder.ts';
import type { DataStore } from './store.ts';
import { countRows } from './schema.ts';

/**
 * Keeps potager.json, in the chosen folder, up to date with the browser data.
 *
 * - Every change is written to the browser at once (DataStore), then to the file DELAY_MS later.
 * - When a folder is connected (startup, choice, permission given back), the most recent
 *   version wins: the file if it is newer than the browser data, otherwise the file is updated.
 *   Whatever loses is first kept as a safety copy in "sauvegardes" when it holds unsaved work.
 * - R17: without a folder, the app works on the browser data and says so.
 */

export type SyncMode =
  | 'starting'
  /** R17: the browser cannot write in a folder. */
  | 'unsupported'
  /** R17: no folder chosen yet. */
  | 'no-folder'
  /** A folder was chosen, but the browser needs a click to use it again. */
  | 'needs-permission'
  | 'connected'
  | 'error';

export interface SyncStatus {
  mode: SyncMode;
  folderName: string | null;
  /** Last time potager.json was written or read successfully. */
  lastSavedAt: number | null;
  /** Some changes are not in potager.json yet. */
  pending: boolean;
  /** potager.json is being read or written right now (top bar animation, lot H). */
  saving: boolean;
  /** Size of potager.json in bytes, when known. */
  fileSize: number | null;
  /** What went wrong, for the user (mode "error"). */
  message: string | null;
}

export const MESSAGES = {
  write: "Impossible d'enregistrer dans le dossier Potager. Vérifie que Google Drive est lancé, puis réessaie.",
  read: 'Impossible de lire le dossier Potager. Vérifie que Google Drive est lancé, puis réessaie.',
} as const;

/** Browser-only values (DataStore.getLocal). */
const LAST_WRITTEN_CHANGE_KEY = 'lastWrittenChangeAt';
const LAST_SAVED_AT_KEY = 'lastSavedAt';
const FILE_SIZE_KEY = 'fileSize';

export interface FolderSyncOptions {
  appVersion: string;
  /** Wait after the last change before writing the file. */
  delayMs?: number;
  /** Wait before trying again after a failed write. */
  retryMs?: number;
  now?: () => number;
  /** Called after each successful write of potager.json (weekly copy). */
  afterWrite?: (folder: Folder, text: string) => Promise<void>;
}

export class FolderSync {
  private folder: Folder | null = null;
  /** False until potager.json was read once for this folder: writing before would risk losing it. */
  private reconciled = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  /** File operations queued or running (status.saving). */
  private running = 0;
  private readonly listeners = new Set<() => void>();
  private status: SyncStatus = {
    mode: 'starting',
    folderName: null,
    lastSavedAt: null,
    pending: false,
    saving: false,
    fileSize: null,
    message: null,
  };
  private readonly delayMs: number;
  private readonly retryMs: number;
  private readonly now: () => number;

  constructor(
    private readonly store: DataStore,
    private readonly options: FolderSyncOptions,
  ) {
    this.delayMs = options.delayMs ?? 3000;
    this.retryMs = options.retryMs ?? 30_000;
    this.now = options.now ?? Date.now;
    store.onChange(() => this.changed());
  }

  getStatus(): SyncStatus {
    return this.status;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** The folder in use, if any. */
  currentFolder(): Folder | null {
    return this.folder;
  }

  /** No folder to write to (R17): the data stays in the browser. */
  async setDisconnected(mode: 'unsupported' | 'no-folder' | 'needs-permission', folderName: string | null = null) {
    this.folder = null;
    this.clearTimer();
    this.update({ mode, folderName, message: null, ...(await this.savedInfo()) });
  }

  /** Uses this folder from now on; the most recent version wins (file or browser). */
  async connect(folder: Folder): Promise<void> {
    this.folder = folder;
    this.reconciled = false;
    this.clearTimer();
    this.update({ mode: 'connected', folderName: folder.name, message: null });
    await this.enqueue(() => this.reconcile(folder));
  }

  /** Writes potager.json now ("Enregistrer maintenant", leaving the page). */
  async saveNow(): Promise<void> {
    this.clearTimer();
    const folder = this.folder;
    if (!folder) return;
    await this.enqueue(() => (this.reconciled ? this.write(folder) : this.reconcile(folder)));
  }

  /** Writes a copy of the browser data in "sauvegardes". Returns its path. */
  async writeSafetyCopy(kind: SafetyCopyKind): Promise<string | null> {
    const folder = this.folder;
    if (!folder) return null;
    const { data, changedAt } = await this.store.snapshotWithDate();
    const path = safetyCopyPath(kind, this.now());
    await folder.write(path, serialize(data, changedAt, this.options.appVersion));
    return path;
  }

  private changed(): void {
    this.update({ pending: true });
    if (this.folder && this.status.mode !== 'needs-permission') this.schedule(this.delayMs);
  }

  private schedule(delay: number): void {
    this.clearTimer();
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.saveNow();
    }, delay);
  }

  private clearTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  /** One file operation at a time; an unexpected failure shows the write error. */
  private enqueue(task: () => Promise<void>): Promise<void> {
    const run = () => task().catch((error: unknown) => this.fail(error, MESSAGES.write));
    this.running++;
    this.update({ saving: true });
    const next = this.queue.then(run, run).finally(() => {
      this.running--;
      if (this.running === 0) this.update({ saving: false });
    });
    this.queue = next.catch(() => {});
    return next;
  }

  private async reconcile(folder: Folder): Promise<void> {
    let text: string | null;
    try {
      text = await folder.read(DATA_FILE);
    } catch (error) {
      this.fail(error, MESSAGES.read);
      return;
    }
    this.reconciled = true;
    if (text === null) {
      await this.write(folder);
      return;
    }

    let file;
    try {
      file = parse(text);
    } catch (error) {
      if (!(error instanceof FileFormatError)) throw error;
      // Never overwrite a file we cannot read without keeping it.
      await this.keep(folder, 'illisible', text);
      await this.write(folder);
      return;
    }

    const browserChangedAt = await this.store.lastChangeAt();
    if (file.changedAt > browserChangedAt) {
      if (await this.hasUnsavedWork()) await this.writeSafetyCopy('navigateur');
      await this.store.replaceAll(file.data, { changedAt: file.changedAt, notify: false });
      await this.recordSaved(file.changedAt, byteLength(text));
    } else if (file.changedAt < browserChangedAt) {
      // A file this browser wrote itself only lacks the latest changes: no need to keep it.
      if (file.changedAt !== (await this.lastWrittenChangeAt())) await this.keep(folder, 'avant-remplacement', text);
      await this.write(folder);
    } else {
      await this.recordSaved(file.changedAt, byteLength(text));
    }
  }

  private async write(folder: Folder): Promise<void> {
    const { data, changedAt } = await this.store.snapshotWithDate();
    const text = serialize(data, changedAt, this.options.appVersion);
    try {
      await folder.write(DATA_FILE, text);
    } catch (error) {
      this.fail(error, MESSAGES.write);
      return;
    }
    // Before announcing the save, so that screens listing the copies see the new one.
    await this.options.afterWrite?.(folder, text).catch(() => {});
    await this.recordSaved(changedAt, byteLength(text));
    if (this.status.pending) this.schedule(this.delayMs); // changed during the write
  }

  private async keep(folder: Folder, kind: SafetyCopyKind, text: string): Promise<void> {
    await folder.write(safetyCopyPath(kind, this.now()), text);
  }

  private async lastWrittenChangeAt(): Promise<number> {
    const written = await this.store.getLocal(LAST_WRITTEN_CHANGE_KEY);
    return typeof written === 'number' ? written : 0;
  }

  private async hasUnsavedChanges(): Promise<boolean> {
    return (await this.store.lastChangeAt()) > (await this.lastWrittenChangeAt());
  }

  /** Unsaved browser changes worth a safety copy (an empty browser has nothing to keep). */
  private async hasUnsavedWork(): Promise<boolean> {
    return (await this.hasUnsavedChanges()) && countRows(await this.store.snapshot()) > 0;
  }

  private async recordSaved(changedAt: number, fileSize: number): Promise<void> {
    const now = this.now();
    await this.store.setLocal(LAST_WRITTEN_CHANGE_KEY, changedAt);
    await this.store.setLocal(LAST_SAVED_AT_KEY, now);
    await this.store.setLocal(FILE_SIZE_KEY, fileSize);
    if (this.folder === null) return; // disconnected meanwhile
    this.update({
      mode: 'connected',
      message: null,
      lastSavedAt: now,
      fileSize,
      pending: (await this.store.lastChangeAt()) > changedAt,
    });
  }

  private fail(error: unknown, message: string): void {
    if (error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError')) {
      // The browser withdrew the permission: a click is needed to give it back.
      this.folder = null;
      this.update({ mode: 'needs-permission', message: null });
      return;
    }
    this.update({ mode: 'error', message });
    this.schedule(this.retryMs);
  }

  private async savedInfo(): Promise<Pick<SyncStatus, 'lastSavedAt' | 'fileSize' | 'pending'>> {
    const lastSavedAt = await this.store.getLocal(LAST_SAVED_AT_KEY);
    const fileSize = await this.store.getLocal(FILE_SIZE_KEY);
    return {
      lastSavedAt: typeof lastSavedAt === 'number' ? lastSavedAt : null,
      fileSize: typeof fileSize === 'number' ? fileSize : null,
      pending: await this.hasUnsavedChanges(),
    };
  }

  private update(patch: Partial<SyncStatus>): void {
    this.status = { ...this.status, ...patch };
    this.listeners.forEach((listener) => listener());
  }
}

function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}
