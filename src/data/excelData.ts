import { exportRows, planImport, type ExcelRows, type GardenData, type ImportPlan } from '../domain/excelImport.ts';
import type { IsoDate } from '../domain/model.ts';
import { writeWorkbook } from './excelFile.ts';
import type { DataStore } from './store.ts';

/** Crops and harvests to and from Excel (journal 287). */

async function gardenData({ db }: DataStore): Promise<GardenData> {
  return {
    beds: await db.beds.toArray(),
    plantings: await db.plantings.toArray(),
    harvests: await db.harvests.toArray(),
    varieties: await db.varieties.toArray(),
    species: await db.species.toArray(),
    families: await db.families.toArray(),
  };
}

/** The workbook of the garden; blank: the template to fill in, with its own species and beds in the lists. */
export async function excelContent(store: DataStore, blank: boolean): Promise<ArrayBuffer> {
  const data = await gardenData(store);
  const byName = (a: string, b: string) => a.localeCompare(b, 'fr', { numeric: true, sensitivity: 'base' });
  return writeWorkbook(blank ? { plantings: [], harvests: [] } : exportRows(data), {
    species: data.species.map((s) => s.name).sort(byName),
    beds: [...new Set(data.beds.filter((b) => !b.archived).map((b) => b.code))].sort(byName),
  });
}

/** What importing those rows would do; nothing is written. */
export async function previewImport(store: DataStore, rows: ExcelRows, today: IsoDate): Promise<ImportPlan> {
  return planImport(rows, await gardenData(store), today, Date.now());
}

/** Imports the rows, all in one change. Worked out again from the data of that moment: no line goes in twice. */
export function importRows(store: DataStore, rows: ExcelRows, today: IsoDate): Promise<ImportPlan> {
  const { db } = store;
  return store.commit([db.beds, db.plantings, db.harvests, db.varieties, db.species, db.families], async (now) => {
    const plan = planImport(rows, await gardenData(store), today, now);
    await db.varieties.bulkPut(plan.varieties);
    await db.plantings.bulkPut([...plan.ended, ...plan.plantings]);
    await db.harvests.bulkPut(plan.harvests);
    return plan;
  });
}
