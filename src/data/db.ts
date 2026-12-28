import { Dexie, type Table } from 'dexie';
import type { Id } from '../domain/model.ts';
import { bedV7, decorV3, decorV6, plantingV7, speciesV7, speciesV8, gardenV3, settingsV5, sowingBatchV4, speciesV2, terrainV3 } from './migrations.ts';
import { DATA_TABLES, type DataRows } from './schema.ts';

/** Browser-only state, never written to potager.json (folder handle, save dates). */
export interface LocalRecord {
  key: string;
  value: unknown;
}

/**
 * IndexedDB database (Dexie). Version 8 of the browser schema.
 * The browser schema version is independent from the file format version (fileFormat.ts).
 * Screens never use it directly: they go through DataStore (store.ts).
 */
export class PotagerDatabase extends Dexie {
  declare terrain: Table<DataRows['terrain'], Id>;
  declare decor: Table<DataRows['decor'], Id>;
  declare gardens: Table<DataRows['gardens'], Id>;
  declare beds: Table<DataRows['beds'], Id>;
  declare families: Table<DataRows['families'], Id>;
  declare species: Table<DataRows['species'], Id>;
  declare varieties: Table<DataRows['varieties'], Id>;
  declare sowingBatches: Table<DataRows['sowingBatches'], Id>;
  declare plantings: Table<DataRows['plantings'], Id>;
  declare harvests: Table<DataRows['harvests'], Id>;
  declare settings: Table<DataRows['settings'], Id>;
  declare local: Table<LocalRecord, string>;

  constructor(name = 'potager') {
    super(name);
    // Primary key first, then the indexes used to look things up.
    this.version(1).stores({
      terrain: 'id',
      decor: 'id, kind',
      gardens: 'id',
      beds: 'id, gardenId, code',
      families: 'id',
      species: 'id, familyId',
      varieties: 'id, speciesId',
      sowingBatches: 'id, varietyId, sownOn',
      plantings: 'id, bedId, varietyId, batchId, startOn',
      harvests: 'id, plantingId, harvestedOn',
      settings: 'id',
      local: 'key',
    });
    // Version 2 (file format 2): species get notes. Same tables and indexes.
    this.version(2)
      .stores({})
      .upgrade((tx) => replaceRows(tx.table('species'), (row) => speciesV2(row)));
    // Version 3 (file format 3): placed background, more decor kinds, rectangular gardens.
    this.version(3)
      .stores({})
      .upgrade(async (tx) => {
        await replaceRows(tx.table('terrain'), (row) => terrainV3(row));
        await replaceRows(tx.table('decor'), (row) => decorV3(row));
        await replaceRows(tx.table('gardens'), gardenV3);
      });
    // Version 4 (file format 4): a sowing batch gets a place, a container and "to transplant".
    this.version(4)
      .stores({})
      .upgrade((tx) => replaceRows(tx.table('sowingBatches'), (row) => sowingBatchV4(row)));
    // Version 5 (file format 5): the preferences get the season opened ahead of time.
    this.version(5)
      .stores({})
      .upgrade((tx) => replaceRows(tx.table('settings'), (row) => settingsV5(row)));
    // Version 6 (file format 6, lot P1): fences; no row of version 5 changes.
    this.version(6)
      .stores({})
      .upgrade((tx) => replaceRows(tx.table('decor'), (row) => decorV6(row)));
    // Version 7 (file format 7, lot P2): spacing of the species, places of the plants on a bed.
    this.version(7)
      .stores({})
      .upgrade(async (tx) => {
        await replaceRows(tx.table('species'), (row) => speciesV7(row));
        await replaceRows(tx.table('beds'), (row) => bedV7(row));
        await replaceRows(tx.table('plantings'), (row) => plantingV7(row));
      });
    // Version 8 (file format 8, lot S): periods of a species changed by the gardener.
    this.version(8)
      .stores({})
      .upgrade((tx) => replaceRows(tx.table('species'), (row) => speciesV8(row)));
  }

  dataTables(): Table[] {
    return DATA_TABLES.map((name) => this.table(name));
  }
}

/** Rewrites every row of a table with the same migration as the file (migrations.ts). */
async function replaceRows(
  table: Table,
  change: (row: Record<string, unknown>, index: number) => Record<string, unknown>,
): Promise<void> {
  const rows = (await table.toArray()) as Array<Record<string, unknown>>;
  if (rows.length) await table.bulkPut(rows.map(change));
}
