import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { parseDay, type ExcelRows } from '../domain/excelImport.ts';
import { PotagerDatabase } from './db.ts';
import { excelContent, importRows, previewImport } from './excelData.ts';
import { ExcelFileError, readWorkbook, writeWorkbook } from './excelFile.ts';
import { DataStore } from './store.ts';
import { sampleSnapshot } from './testData.ts';

const TODAY = '2026-12-28';
const crop = { line: 2, species: '', variety: '', bed: 'A1', startOn: '', origin: '', plantCount: '', share: '', endOn: '' };
const harvest = { line: 2, harvestedOn: '', species: 'Tomate', variety: '', bed: '', quantity: '1', unit: 'kg', note: '' };

let store: DataStore;
let n = 0;
beforeEach(async () => {
  store = new DataStore(new PotagerDatabase(`excel-${n++}`));
  await store.replaceAll(sampleSnapshot(), { changedAt: 1, notify: false });
});

describe('Excel workbook', () => {
  it('exports, then imports into an empty garden, with the same crops and harvests', async () => {
    const rows = await readWorkbook(await excelContent(store, false));
    const before = await store.snapshot();
    await store.replaceAll({ ...before, plantings: [], harvests: [] }, { changedAt: 2, notify: false });
    const plan = await importRows(store, rows, TODAY);
    expect(plan.problems).toEqual([]);
    const after = await store.snapshot();
    const { id: _a, updatedAt: _b, ...planted } = after.plantings[0]!;
    const { id: _c, updatedAt: _d, ...expected } = before.plantings[0]!;
    expect(planted).toEqual(expected);
    expect(after.harvests[0]).toMatchObject({ harvestedOn: '2026-08-02', quantity: 1.8, unit: 'kg', plantingId: after.plantings[0]!.id });
  });

  it('adds nothing when its own export is imported', async () => {
    const plan = await importRows(store, await readWorkbook(await excelContent(store, false)), TODAY);
    expect(plan).toMatchObject({ plantings: [], harvests: [], ended: [], problems: [], known: 2 });
  });

  it('gives a blank template', async () => {
    expect(await readWorkbook(await excelContent(store, true))).toEqual({ plantings: [], harvests: [] });
  });

  it('refuses a file that is not a workbook', async () => {
    await expect(readWorkbook(new TextEncoder().encode('bonjour').buffer as ArrayBuffer)).rejects.toThrow(ExcelFileError);
  });
});

describe('import of handwritten notes', () => {
  it('understands plurals, accents, typed dates and new varieties, and links harvests to crops of the file', async () => {
    const rows: ExcelRows = {
      plantings: [{ ...crop, species: 'tomates', variety: 'Cœur de bœuf', bed: 'a1', startOn: '15/5/25', endOn: '01/10/2025' }],
      harvests: [{ ...harvest, species: 'TOMATE', variety: 'coeur de boeuf', harvestedOn: '02/08/2025', quantity: '1,5', unit: 'kilos' }],
    };
    const plan = await importRows(store, rows, TODAY);
    expect(plan.problems).toEqual([]);
    expect(plan.varieties.map((v) => v.name)).toEqual(['Cœur de bœuf']);
    expect(plan.plantings[0]).toMatchObject({ startOn: '2025-05-15', endOn: '2025-10-01', share: 'whole', origin: 'bought' });
    expect(plan.harvests[0]).toMatchObject({ plantingId: plan.plantings[0]!.id, quantity: 1.5, unit: 'kg' });
    // Imported again: nothing new.
    expect(await importRows(store, rows, TODAY)).toMatchObject({ plantings: [], harvests: [], varieties: [], known: 2 });
  });

  it('marks a crop that comes back too early (R3)', async () => {
    const plan = await previewImport(store, { plantings: [{ ...crop, species: 'Tomate', startOn: '2027-05-15' }], harvests: [] }, TODAY);
    expect(plan.plantings[0]!.placedDespiteAlert).toBe(true);
  });

  it('completes the end date of a crop already in the app', async () => {
    const row = { ...crop, species: 'Tomate', variety: 'Variété test', startOn: '2026-05-20', endOn: '2026-10-10' };
    const plan = await importRows(store, { plantings: [row], harvests: [] }, TODAY);
    expect(plan.plantings).toEqual([]);
    expect((await store.snapshot()).plantings).toMatchObject([{ id: 'pl-1', endOn: '2026-10-10', plantCount: 6 }]);
  });

  it('keeps two identical harvests of the same day, once each', async () => {
    const row = { ...harvest, harvestedOn: '2026-08-03' };
    const rows = { plantings: [], harvests: [row, { ...row, line: 3 }] };
    expect((await importRows(store, rows, TODAY)).harvests).toHaveLength(2);
    expect(await importRows(store, rows, TODAY)).toMatchObject({ harvests: [], known: 2 });
  });

  it('reports the lines to correct and imports the others', async () => {
    const plan = await importRows(
      store,
      {
        plantings: [
          { ...crop, species: 'Licorne', startOn: '2026-05-01' },
          { ...crop, line: 3, species: 'Tomate', bed: 'Z9', startOn: '2026-05-01' },
          { ...crop, line: 4, species: 'Tomate', startOn: '31/02/2026' },
          { ...crop, line: 5, species: 'Tomate', startOn: '2024-05-01' },
        ],
        harvests: [
          { ...harvest, harvestedOn: '2023-08-01' },
          { ...harvest, line: 3, harvestedOn: '2027-08-01' },
          { ...harvest, line: 4, harvestedOn: '2026-08-01', unit: '' },
        ],
      },
      TODAY,
    );
    expect(plan.problems.map((p) => `${p.sheet} ${p.line}`)).toEqual([
      'Plantations 2', 'Plantations 3', 'Plantations 4', 'Récoltes 2', 'Récoltes 3', 'Récoltes 4',
    ]);
    expect(plan.plantings).toHaveLength(1);
    expect(plan.warnings).toMatchObject([{ line: 5 }]);
  });
});

it('reads dates typed by hand', () => {
  expect(parseDay('5/6/2026')).toBe('2026-06-05');
  expect(parseDay('mai 2026')).toBeNull();
});

it('writes real Excel dates', async () => {
  const rows: ExcelRows = { plantings: [{ ...crop, species: 'Tomate', startOn: '2026-05-01' }], harvests: [] };
  expect((await readWorkbook(await writeWorkbook(rows, { species: ['Tomate'], beds: ['A1'] }))).plantings[0]?.startOn).toBe('2026-05-01');
});
