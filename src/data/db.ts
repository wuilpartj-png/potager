import { Dexie, type Table } from 'dexie';
import type { Id } from '../domain/model.ts';
import { DATA_TABLES, type DataRows } from './schema.ts';

/** Browser-only state, never written to potager.json (folder handle, save dates). */
export interface LocalRecord {
  key: string;
  value: unknown;
}

/**
 * IndexedDB database (Dexie). Version 2 of the browser schema.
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
      .upgrade((tx) =>
        tx
          .table('species')
          .toCollection()
          .modify((species: { notes?: unknown }) => {
            if (typeof species.notes !== 'string') species.notes = '';
          }),
      );
  }

  dataTables(): Table[] {
    return DATA_TABLES.map((name) => this.table(name));
  }
}
