import { useEffect, useState, useSyncExternalStore } from 'react';
import { liveQuery } from 'dexie';
import { followGarden, recutBeds, splitGarden } from '../domain/beds.ts';
import { defaultCatalog } from '../domain/catalog.ts';
import type { PlanEdit, PlanItems } from '../domain/planEdit.ts';
import { currentSeason } from '../domain/season.ts';
import { todayIso } from '../domain/sowing.ts';
import {
  TERRAIN_ID,
  emptyTerrain,
  type PlanBackground,
  type Bed,
  type BedLayout,
  type DecorItem,
  type Family,
  type Garden,
  type Harvest,
  type Id,
  type Planting,
  type Preferences,
  type SowingBatch,
  type Species,
  type Terrain,
  type Variety,
} from '../domain/model.ts';
import { listBackups, writeWeeklyBackup, type BackupCopy } from './backups.ts';
import * as catalogData from './catalogData.ts';
import * as cropData from './cropData.ts';
import * as harvestData from './harvestData.ts';
import type { FamilyPatch, SpeciesInput, VarietyInput } from './catalogData.ts';
import { PotagerDatabase } from './db.ts';
import { MAX_FILE_BYTES, MESSAGES as FILE_MESSAGES, FileFormatError } from './fileFormat.ts';
import {
  BrowserFolder,
  folderAccessAvailable,
  folderPermission,
  isDirectoryHandle,
  pickFolder,
} from './folder.ts';
import * as excelData from './excelData.ts';
import { EXCEL_MESSAGES, ExcelFileError, readWorkbook } from './excelFile.ts';
import type { ExcelRows, ImportPlan } from '../domain/excelImport.ts';
import { exportFileName, exportText, keepCurrentState, restoreCopy, type RestoreResult } from './restore.ts';
import { PictureStore, pictureFileName } from './pictures.ts';
import { PlanHistory } from './planData.ts';
import { DataStore, type PreferencesPatch } from './store.ts';
import * as seasonData from './seasonData.ts';
import { FolderSync, type SyncStatus } from './sync.ts';

/**
 * The app's data: one database, one store, one folder sync.
 * Screens use what this file exports, never the database directly.
 */

export const dataStore = new DataStore(new PotagerDatabase(), Date.now, defaultCatalog());
export const folderSync = new FolderSync(dataStore, {
  appVersion: __APP_VERSION__,
  // The first save of each week also goes to "sauvegardes".
  async afterWrite(folder, text) {
    const { weeklyBackup, backupsToKeep } = await dataStore.getPreferences();
    if (weeklyBackup) await writeWeeklyBackup(folder, text, Date.now(), backupsToKeep);
  },
});

/** The chosen folder, remembered by the browser (IndexedDB can keep folder handles). */
const FOLDER_HANDLE_KEY = 'folderHandle';

/** Called once at startup. */
export async function startData(): Promise<void> {
  // Ask the browser not to clear the data when the disk is full (granted silently to installed apps).
  void navigator.storage?.persist?.().catch(() => false);
  await dataStore.ensureDefaults();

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

/** Current preferences, kept up to date; undefined while loading. */
export function usePreferences(): Preferences | undefined {
  const [value, setValue] = useState<Preferences>();
  useEffect(() => {
    const subscription = liveQuery(() => dataStore.getPreferences()).subscribe({ next: setValue });
    return () => subscription.unsubscribe();
  }, []);
  return value;
}

export function updatePreferences(patch: PreferencesPatch): Promise<void> {
  return dataStore.updatePreferences(patch);
}

/** R15: the season the app works on (the one opened ahead of time, or the year of today); undefined while loading. */
export function useCurrentSeason(): number | undefined {
  const prefs = usePreferences();
  return prefs && currentSeason(prefs.openedSeason, todayIso());
}

/** R15 "Ouvrir la saison": the crops of endIds end on 31 December. Returns how many ended. */
export const openSeason = (season: number, endIds: Id[]) => seasonData.openSeason(dataStore, season, endIds, todayIso());

export interface Catalog {
  families: Family[];
  species: Species[];
  varieties: Variety[];
}

/** Families, species and varieties, kept up to date; undefined while loading. */
export function useCatalog(): Catalog | undefined {
  const [value, setValue] = useState<Catalog>();
  useEffect(() => {
    const { db } = dataStore;
    const subscription = liveQuery(async () => ({
      families: await db.families.toArray(),
      species: await db.species.toArray(),
      varieties: await db.varieties.toArray(),
    })).subscribe({ next: setValue });
    return () => subscription.unsubscribe();
  }, []);
  return value;
}

/** R6: the return delay of a family is editable (null = out of rotation). */
export const updateFamily = (id: Id, patch: FamilyPatch) => catalogData.updateFamily(dataStore, id, patch);
export const saveSpecies = (input: SpeciesInput & { id?: Id | undefined }) => catalogData.saveSpecies(dataStore, input);
export const updateSpecies = (id: Id, patch: Partial<SpeciesInput>) => catalogData.updateSpecies(dataStore, id, patch);
export const saveVariety = (input: VarietyInput & { id?: Id | undefined }) => catalogData.saveVariety(dataStore, input);
/** False when the variety is in use: it then stays. */
export const deleteVariety = (id: Id) => catalogData.deleteVariety(dataStore, id);
export type { SpeciesInput, VarietyInput } from './catalogData.ts';

export interface Growing {
  /** Every bed, archived ones included: they carry the history of the beds that replace them (R5). */
  beds: Bed[];
  plantings: Planting[];
  batches: SowingBatch[];
}

/** Beds, crops placed on them and sowing batches, kept up to date; undefined while loading. */
export function useGrowing(): Growing | undefined {
  const [value, setValue] = useState<Growing>();
  useEffect(() => {
    const { db } = dataStore;
    const subscription = liveQuery(async () => ({
      beds: await db.beds.toArray(),
      plantings: await db.plantings.toArray(),
      batches: await db.sowingBatches.toArray(),
    })).subscribe({ next: setValue });
    return () => subscription.unsubscribe();
  }, []);
  return value;
}

export const saveBatch = (input: cropData.BatchInput & { id?: Id | undefined }) => cropData.saveBatch(dataStore, input);
export const transplantBatch = (id: Id, on: string, plants: number) => cropData.transplantBatch(dataStore, id, on, plants);
export const recordLoss = (id: Id, plants: number) => cropData.recordLoss(dataStore, id, plants);
export const updateBatchNotes = (id: Id, notes: string) => cropData.updateBatchNotes(dataStore, id, notes);
/** False when crops were placed from the batch: it then stays. */
export const deleteBatch = (id: Id) => cropData.deleteBatch(dataStore, id);
export const addPlanting = (input: cropData.PlantingInput) => cropData.addPlanting(dataStore, input);
export const endPlanting = (id: Id, endOn: string | null) => cropData.endPlanting(dataStore, id, endOn);
export const changePlantingStart = (id: Id, startOn: string) => cropData.changePlantingStart(dataStore, id, startOn);
/** False when the crop has harvests: it then stays. */
export const deletePlanting = (id: Id) => cropData.deletePlanting(dataStore, id);
export const placeInSlots = (input: cropData.SlotPlacement) => cropData.placeInSlots(dataStore, input);
export const moveSlot = (plantingId: Id, from: number, to: number) => cropData.moveSlot(dataStore, plantingId, from, to);
export const harvestSlot = (plantingId: Id, slot: number, on: string) => cropData.harvestSlot(dataStore, plantingId, slot, on);
export type { BatchInput, CropChoice, PlantingInput, SlotPlacement } from './cropData.ts';

/** Every harvest, kept up to date; undefined while loading. */
export function useHarvests(): Harvest[] | undefined {
  const [value, setValue] = useState<Harvest[]>();
  useEffect(() => {
    const subscription = liveQuery(() => dataStore.db.harvests.toArray()).subscribe({ next: setValue });
    return () => subscription.unsubscribe();
  }, []);
  return value;
}

export const addHarvest = (input: harvestData.HarvestInput) => harvestData.addHarvest(dataStore, input);
export const deleteHarvest = (id: Id) => harvestData.deleteHarvest(dataStore, id);

/** Changes of the plan, with "Annuler" and "Rétablir". */
export const planHistory = new PlanHistory(dataStore);
dataStore.onReplaced(() => planHistory.clear());

export interface Plan {
  terrain: Terrain | null;
  decor: DecorItem[];
  gardens: Garden[];
  /** Beds in use (not archived). */
  beds: Bed[];
}

/** The plan, kept up to date; undefined while loading. */
export function usePlan(): Plan | undefined {
  const [value, setValue] = useState<Plan>();
  useEffect(() => {
    const { db } = dataStore;
    const subscription = liveQuery(async () => ({
      terrain: (await db.terrain.get(TERRAIN_ID)) ?? null,
      decor: await db.decor.toArray(),
      gardens: await db.gardens.toArray(),
      beds: (await db.beds.toArray()).filter((bed) => !bed.archived),
    })).subscribe({ next: setValue });
    return () => subscription.unsubscribe();
  }, []);
  return value;
}

/** Changes the land (outline, background, north); can be undone. */
export function changeTerrain(update: (terrain: Terrain) => Terrain): Promise<void> {
  return planHistory.change(async (db, now) => {
    const current = (await db.terrain.get(TERRAIN_ID)) ?? emptyTerrain();
    await db.terrain.put({ ...update(current), id: TERRAIN_ID, updatedAt: now });
  });
}

/** Places a new object of the decor (tree, building, text, dimension); can be undone. */
export function addDecor(item: Omit<DecorItem, 'updatedAt'>): Promise<void> {
  return planHistory.change(async (db, now) => {
    await db.decor.put({ ...item, updatedAt: now });
  });
}

/** Changes an object of the decor (moved, resized, renamed); can be undone. */
export function updateDecor(id: Id, update: (item: DecorItem) => DecorItem): Promise<void> {
  return planHistory.change(async (db, now) => {
    const item = await db.decor.get(id);
    if (item) await db.decor.put({ ...update(item), id, updatedAt: now });
  });
}

export function removeDecor(id: Id): Promise<void> {
  return planHistory.change(async (db) => {
    await db.decor.delete(id);
  });
}

/** Places a new garden ("Zone de potager"); can be undone. */
export function addGarden(garden: Omit<Garden, 'updatedAt'>): Promise<void> {
  return planHistory.change(async (db, now) => {
    await db.gardens.put({ ...garden, updatedAt: now });
  });
}

/** Changes a garden; its beds follow when it is moved or turned. Can be undone. */
export function updateGarden(id: Id, update: (garden: Garden) => Garden): Promise<void> {
  return planHistory.change(async (db, now) => {
    const before = await db.gardens.get(id);
    if (!before) return;
    const after = { ...update(before), id, updatedAt: now };
    await db.gardens.put(after);
    if (before.position.x !== after.position.x || before.position.y !== after.position.y || before.rotation !== after.rotation) {
      const beds = (await db.beds.where('gardenId').equals(id).toArray()).filter((b) => !b.archived);
      await db.beds.bulkPut(followGarden(before, after, beds).map((b) => ({ ...b, updatedAt: now })));
    }
  });
}

/** Removes a garden; its beds are archived with their history (R5). Can be undone. */
export function removeGarden(id: Id): Promise<void> {
  return planHistory.change(async (db, now) => {
    const beds = (await db.beds.where('gardenId').equals(id).toArray()).filter((b) => !b.archived);
    await db.beds.bulkPut(beds.map((b) => ({ ...b, archived: true, updatedAt: now })));
    await db.gardens.delete(id);
  });
}

/** R13: cuts a garden into beds; the current beds are archived and replaced. Can be undone. */
export function cutGarden(id: Id, layout: BedLayout): Promise<void> {
  return planHistory.change(async (db, now) => {
    const garden = await db.gardens.get(id);
    if (!garden) return;
    const split = splitGarden(garden, layout);
    if (!split.fits) return;
    const { archived, created } = recutBeds(garden, await db.beds.where('gardenId').equals(id).toArray(), split);
    await db.beds.bulkPut([...archived, ...created].map((b) => ({ ...b, updatedAt: now })));
    await db.gardens.put({ ...garden, layout, updatedAt: now });
  });
}

/** Places a bed alone ("Planche seule"); can be undone. */
export function addBed(bed: Omit<Bed, 'updatedAt'>): Promise<void> {
  return planHistory.change(async (db, now) => {
    await db.beds.put({ ...bed, updatedAt: now });
  });
}

export function updateBed(id: Id, update: (bed: Bed) => Bed): Promise<void> {
  return planHistory.change(async (db, now) => {
    const bed = await db.beds.get(id);
    if (bed) await db.beds.put({ ...update(bed), id, updatedAt: now });
  });
}

/**
 * Changes several things of the plan at once (selection of lot P1: paste, move, turn, delete),
 * from the plan as it is in the database: one change, one "Annuler".
 */
export function editPlan(make: (items: PlanItems) => PlanEdit): Promise<void> {
  return planHistory.change(async (db, now) => {
    const items: PlanItems = {
      decor: await db.decor.toArray(),
      gardens: await db.gardens.toArray(),
      beds: (await db.beds.toArray()).filter((b) => !b.archived),
    };
    const edit = make(items);
    const stamp = <T>(rows: T[] = []) => rows.map((row) => ({ ...row, updatedAt: now }));
    if (edit.removeDecor?.length) await db.decor.bulkDelete(edit.removeDecor);
    if (edit.removeGardens?.length) await db.gardens.bulkDelete(edit.removeGardens);
    await db.decor.bulkPut(stamp(edit.decor));
    await db.gardens.bulkPut(stamp(edit.gardens));
    await db.beds.bulkPut(stamp(edit.beds));
  });
}

/** R5: a bed taken off the plan is archived, never deleted: it keeps its history. */
export function archiveBed(id: Id): Promise<void> {
  return updateBed(id, (bed) => ({ ...bed, archived: true }));
}

const pictureStore = new PictureStore(dataStore, () => folderSync.currentFolder());

/** Puts a new background picture under the plan. inFolder: false when it is only in this browser. */
export async function importBackground(
  picture: { blob: Blob; width: number; height: number },
  placement: Omit<PlanBackground, 'file' | 'opacity' | 'visible' | 'reference'>,
): Promise<{ inFolder: boolean }> {
  const file = pictureFileName(Date.now());
  const result = await pictureStore.save(file, picture.blob);
  await changeTerrain((terrain) => ({
    ...terrain,
    background: { ...placement, file, opacity: 0.5, visible: true, reference: null },
  }));
  return result;
}

/** Address of the background picture to show (an object URL), or null. */
export function useBackgroundPicture(file: string | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  const connected = useSyncStatus().mode === 'connected';
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    let objectUrl: string | null = null;
    let alive = true;
    void pictureStore.load(file).then((blob) => {
      if (!alive || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file, connected]); // once the folder is connected, a picture from another PC can be read
  return url;
}

// A picture imported without a folder goes to the folder once one is connected (R17).
let wasConnected = false;
folderSync.subscribe(() => {
  const connected = folderSync.getStatus().mode === 'connected';
  if (connected && !wasConnected) {
    void dataStore.db.terrain.get(TERRAIN_ID).then((terrain) => {
      if (terrain?.background) return pictureStore.copyToFolder(terrain.background.file);
    });
  }
  wasConnected = connected;
});

export function usePlanHistory(): { canUndo: boolean; canRedo: boolean } {
  return useSyncExternalStore(
    (listener) => planHistory.subscribe(listener),
    () => planHistory.getState(),
  );
}

/** Copies in the "sauvegardes" folder, most recent first (empty without a folder). */
export async function backupCopies(): Promise<BackupCopy[]> {
  const folder = folderSync.currentFolder();
  return folder ? listBackups(folder) : [];
}

/** "Exporter une copie": downloads potager-<date>.json. */
export async function exportCopy(): Promise<void> {
  downloadText(exportFileName(Date.now()), await exportText(dataStore, __APP_VERSION__));
}

const restoreDeps = { store: dataStore, sync: folderSync, appVersion: __APP_VERSION__, download: downloadText };

/** Restores a copy of the "sauvegardes" folder (R14: the current state is copied first). */
export async function restoreBackup(copy: BackupCopy): Promise<RestoreResult> {
  const text = await folderSync.currentFolder()?.read(copy.path);
  if (!text) throw new FileFormatError(FILE_MESSAGES.damaged);
  return restoreCopy(text, restoreDeps);
}

/** Restores a file chosen on the PC (R14). The size is checked before reading it. */
export async function restoreFile(file: File): Promise<RestoreResult> {
  if (file.size > MAX_FILE_BYTES) throw new FileFormatError(FILE_MESSAGES.tooBig);
  return restoreCopy(await file.text(), restoreDeps);
}

/** Downloads the Excel workbook: every crop and harvest, or (blank) the template to fill in. */
export async function downloadExcel(blank: boolean): Promise<void> {
  const content = await excelData.excelContent(dataStore, blank);
  const name = blank ? 'potager-modele.xlsx' : exportFileName(Date.now()).replace('.json', '.xlsx');
  downloadBlob(name, new Blob([content], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}

export interface ExcelPreview {
  fileName: string;
  rows: ExcelRows;
  plan: ImportPlan;
}

/** Reads a filled workbook and says what importing it would do; nothing is written. */
export async function readExcel(file: File): Promise<ExcelPreview> {
  if (file.size > MAX_FILE_BYTES) throw new ExcelFileError(EXCEL_MESSAGES.tooBig);
  const rows = await readWorkbook(await file.arrayBuffer());
  return { fileName: file.name, rows, plan: await excelData.previewImport(dataStore, rows, todayIso()) };
}

/** Adds the rows to the garden, after a copy of the current state (as in R14). */
export async function importExcel(rows: ExcelRows): Promise<{ plan: ImportPlan; safetyCopy: string }> {
  const { safetyCopy } = await keepCurrentState(restoreDeps, 'avant-import');
  return { plan: await excelData.importRows(dataStore, rows, todayIso()), safetyCopy };
}

function downloadText(fileName: string, text: string): void {
  downloadBlob(fileName, new Blob([text], { type: 'application/json' }));
}

function downloadBlob(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export type { BackupCopy } from './backups.ts';
export type { RestoreResult } from './restore.ts';
export { FileFormatError } from './fileFormat.ts';
export { ExcelFileError } from './excelFile.ts';
export { RestoreError } from './restore.ts';

