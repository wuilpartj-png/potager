import { useSyncExternalStore } from 'react';
import { PotagerDatabase } from './db.ts';
import {
  BrowserFolder,
  folderAccessAvailable,
  folderPermission,
  isDirectoryHandle,
  pickFolder,
} from './folder.ts';
import { DataStore } from './store.ts';
import { FolderSync, type SyncStatus } from './sync.ts';

/**
 * The app's data: one database, one store, one folder sync.
 * Screens use what this file exports, never the database directly.
 */

export const dataStore = new DataStore(new PotagerDatabase());
export const folderSync = new FolderSync(dataStore, { appVersion: __APP_VERSION__ });

/** The chosen folder, remembered by the browser (IndexedDB can keep folder handles). */
const FOLDER_HANDLE_KEY = 'folderHandle';

/** Called once at startup. */
export async function startData(): Promise<void> {
  // Ask the browser not to clear the data when the disk is full (granted silently to installed apps).
  void navigator.storage?.persist?.().catch(() => false);

  // Leaving or hiding the app: write what is waiting, without the delay.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && folderSync.getStatus().pending) void folderSync.saveNow();
  });

  if (!folderAccessAvailable()) return folderSync.setDisconnected('unsupported');
  const handle = await dataStore.getLocal(FOLDER_HANDLE_KEY);
  if (!isDirectoryHandle(handle)) return folderSync.setDisconnected('no-folder');
  if ((await folderPermission(handle, false)) === 'granted') {
    await folderSync.connect(new BrowserFolder(handle));
  } else {
    await folderSync.setDisconnected('needs-permission', handle.name);
  }
}

/** "Choisir le dossier" / "Changer de dossier". False when the user closed the window. */
export async function chooseFolder(): Promise<boolean> {
  const handle = await pickFolder();
  if (!handle) return false;
  await dataStore.setLocal(FOLDER_HANDLE_KEY, handle);
  await folderSync.connect(new BrowserFolder(handle));
  return true;
}

/** "Autoriser l'accès": the browser asks the user to allow the folder again. */
export async function giveFolderAccess(): Promise<void> {
  const handle = await dataStore.getLocal(FOLDER_HANDLE_KEY);
  if (!isDirectoryHandle(handle)) return folderSync.setDisconnected('no-folder');
  if ((await folderPermission(handle, true)) === 'granted') await folderSync.connect(new BrowserFolder(handle));
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (listener) => folderSync.subscribe(listener),
    () => folderSync.getStatus(),
  );
}

export type { SyncStatus } from './sync.ts';
