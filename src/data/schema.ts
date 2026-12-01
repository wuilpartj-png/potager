import type {
  Bed,
  DecorItem,
  Family,
  Garden,
  Harvest,
  Planting,
  Preferences,
  SowingBatch,
  Species,
  Terrain,
  Variety,
} from '../domain/model.ts';

/** Tables saved in potager.json, in file order. */
export const DATA_TABLES = [
  'terrain',
  'decor',
  'gardens',
  'beds',
  'families',
  'species',
  'varieties',
  'sowingBatches',
  'plantings',
  'harvests',
  'settings',
] as const;

export type DataTableName = (typeof DATA_TABLES)[number];

export interface DataRows {
  terrain: Terrain;
  decor: DecorItem;
  gardens: Garden;
  beds: Bed;
  families: Family;
  species: Species;
  varieties: Variety;
  sowingBatches: SowingBatch;
  plantings: Planting;
  harvests: Harvest;
  settings: Preferences;
}

/** All the garden data at one moment: what potager.json contains. */
export type Snapshot = { [K in DataTableName]: DataRows[K][] };

export function emptySnapshot(): Snapshot {
  return Object.fromEntries(DATA_TABLES.map((name) => [name, []])) as unknown as Snapshot;
}

export function countRows(snapshot: Snapshot): number {
  return DATA_TABLES.reduce((sum, name) => sum + snapshot[name].length, 0);
}
