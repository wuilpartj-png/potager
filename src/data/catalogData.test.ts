import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { defaultCatalog } from '../domain/catalog.ts';
import { deleteVariety, saveSpecies, saveVariety, updateFamily, updateSpecies } from './catalogData.ts';
import { PotagerDatabase } from './db.ts';
import { DataStore } from './store.ts';
import { sampleSnapshot } from './testData.ts';

let db: PotagerDatabase;
let store: DataStore;
let clock: number;

beforeEach(async () => {
  db = new PotagerDatabase(`test-${crypto.randomUUID()}`);
  clock = 5_000;
  store = new DataStore(db, () => clock, defaultCatalog());
  await store.ensureDefaults();
});

afterEach(async () => {
  await db.delete();
});

describe('catalogue changes', () => {
  it('changes the return delay of a family, as a recorded change (R6)', async () => {
    await updateFamily(store, 'family-brassicaceae', { returnYears: 6 });
    expect(await db.families.get('family-brassicaceae')).toMatchObject({ returnYears: 6, updatedAt: 5_000 });
    expect(await store.lastChangeAt()).toBe(5_000);
  });

  it('adds a species, then changes its sheet and its notes', async () => {
    const id = await saveSpecies(store, {
      name: ' Cerfeuil ',
      latinName: 'Anthriscus cerefolium',
      familyId: 'family-apiaceae',
      kind: 'leaf',
      demand: 'low',
      perennial: false,
      icon: 'parsley',
      notes: '',
      plantSpacing: 25,
      rowSpacing: 30,
      spacingSource: 'Test',
      periods: null,
    });
    expect(await db.species.get(id)).toMatchObject({ name: 'Cerfeuil', familyId: 'family-apiaceae' });

    clock = 6_000;
    await updateSpecies(store, id, { notes: 'Sème-le à l’ombre.' });
    expect(await db.species.get(id)).toMatchObject({ name: 'Cerfeuil', notes: 'Sème-le à l’ombre.', updatedAt: 6_000 });
  });

  it('keeps the periods of the gardener, and goes back to the advised ones (lot S)', async () => {
    const own = { germinate: [], cover: [1, 2], sow: [], plant: [5], harvest: [10] };
    await updateSpecies(store, 'species-leek', { periods: own });
    expect(await db.species.get('species-leek')).toMatchObject({ name: 'Poireau', periods: own, updatedAt: 5_000 });
    expect(await store.lastChangeAt()).toBe(5_000);
    await updateSpecies(store, 'species-leek', { periods: null });
    expect((await db.species.get('species-leek'))?.periods).toBeNull();
  });

  it('adds, renames and deletes a variety', async () => {
    const id = await saveVariety(store, { speciesId: 'species-carrot', name: ' Nantaise ', notes: '' });
    expect(await db.varieties.get(id)).toMatchObject({ name: 'Nantaise', speciesId: 'species-carrot' });

    await saveVariety(store, { id, speciesId: 'species-carrot', name: 'Nantaise 2', notes: 'Bien en sol léger' });
    expect(await db.varieties.count()).toBe(1);
    expect(await db.varieties.get(id)).toMatchObject({ name: 'Nantaise 2', notes: 'Bien en sol léger' });

    expect(await deleteVariety(store, id)).toBe(true);
    expect(await db.varieties.count()).toBe(0);
  });

  it('keeps a variety that is planted, with its history', async () => {
    await store.replaceAll(sampleSnapshot(), { changedAt: 1_000, notify: false });
    expect(await deleteVariety(store, 'var-1')).toBe(false);
    expect(await db.varieties.get('var-1')).toBeDefined();
    expect(await store.lastChangeAt()).toBe(1_000);
  });
});
