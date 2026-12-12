import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { defaultCatalog } from '../domain/catalog.ts';
import type { Bed, Planting, Variety } from '../domain/model.ts';
import { rotation } from '../domain/rotation.ts';
import { cropsToCarry, currentSeason } from '../domain/season.ts';
import { PotagerDatabase } from './db.ts';
import { emptySnapshot } from './schema.ts';
import { openSeason } from './seasonData.ts';
import { DataStore } from './store.ts';

// An invented 2026 season (public repository: no real garden).
const variety = (key: string): Variety => ({ id: `var-${key}`, updatedAt: 1, speciesId: `species-${key}`, name: 'Non précisée', notes: '' });
const bed = (code: string): Bed => ({
  id: `bed-${code}`,
  updatedAt: 1,
  gardenId: null,
  code,
  length: 4,
  width: 1.2,
  position: { x: 0, y: 0 },
  rotation: 0,
  archived: false,
  replacesBedIds: [],
  grid: null,
});
const planting = (id: string, key: string, code: string, startOn: string, endOn: string | null): Planting => ({
  id,
  updatedAt: 1,
  varietyId: `var-${key}`,
  bedId: `bed-${code}`,
  origin: 'direct',
  batchId: null,
  startOn,
  endOn,
  share: 'whole',
  plantCount: null,
  placedDespiteAlert: false,
  slots: [],
});

let db: PotagerDatabase;
let store: DataStore;
let clock = 1_000;

beforeEach(async () => {
  db = new PotagerDatabase(`test-${crypto.randomUUID()}`);
  store = new DataStore(db, () => clock);
  const snapshot = emptySnapshot();
  const catalog = defaultCatalog();
  snapshot.families = catalog.families;
  snapshot.species = catalog.species;
  snapshot.varieties = ['garlic', 'strawberry', 'tomato', 'lettuce', 'leek'].map(variety);
  snapshot.beds = ['A1', 'A2', 'A3', 'A4'].map(bed);
  snapshot.plantings = [
    planting('tomatoes', 'tomato', 'A1', '2026-05-15', '2026-09-30'),
    planting('garlic', 'garlic', 'A2', '2026-10-20', null),
    planting('strawberries', 'strawberry', 'A3', '2024-04-01', null),
    planting('leeks', 'leek', 'A4', '2026-06-10', null),
    // Lettuces forgotten in place: the user does not carry them over.
    planting('lettuces', 'lettuce', 'A4', '2026-04-01', null),
  ];
  await store.replaceAll(snapshot, { changedAt: 1, notify: false });
});

afterEach(async () => {
  await db.delete();
});

describe('opening a season (R15)', () => {
  it('the current season is the opened one, or the year of today', () => {
    expect(currentSeason(null, '2026-12-12')).toBe(2026);
    expect(currentSeason(2027, '2026-12-12')).toBe(2027);
    expect(currentSeason(2027, '2028-01-01')).toBe(2028);
  });

  it('lists the crops that go on: perennials first, not the crops ended in the season', async () => {
    const data = await store.snapshot();
    expect(cropsToCarry(2026, data).map((c) => c.planting.id)).toEqual(['strawberries', 'lettuces', 'leeks', 'garlic']);
  });

  it('end criterion of lot 6b: opening 2027 carries over the garlic of October and the strawberries; 2027 alerts count 2026', async () => {
    clock = 2_000;
    expect(await openSeason(store, 2027, ['lettuces', 'tomatoes'], '2026-12-12')).toBe(1);

    const prefs = await store.getPreferences();
    expect(prefs.openedSeason).toBe(2027);
    expect(await store.lastChangeAt()).toBe(2_000);
    const season = currentSeason(prefs.openedSeason, '2026-12-12');
    expect(season).toBe(2027);

    const data = await store.snapshot();
    expect((await db.plantings.get('lettuces'))?.endOn).toBe('2026-12-31');
    expect((await db.plantings.get('garlic'))?.endOn).toBeNull();
    const rot = rotation({ ...data, currentSeason: season });
    expect(rot.crops('bed-A2', 2027).map((c) => [c.planting.id, c.fromBefore])).toEqual([['garlic', true]]);
    expect(rot.crops('bed-A3', 2027).map((c) => c.planting.id)).toEqual(['strawberries']);
    expect(rot.crops('bed-A4', 2027).map((c) => c.planting.id)).toEqual(['leeks']);
    // 2026 stays readable: the lettuces and the tomatoes are still in it.
    expect(rot.crops('bed-A4', 2026).map((c) => c.planting.id).sort()).toEqual(['leeks', 'lettuces']);
    expect(rot.crops('bed-A1', 2026).map((c) => c.planting.id)).toEqual(['tomatoes']);
    // The tomatoes of 2026 on A1 give the alert in 2027.
    expect(rot.alertFor('bed-A1', 'var-tomato', 2027)).toMatchObject({ lastSeason: 2026, returnSeason: 2030 });
    // The garlic carried over keeps the alliaceae on A2 in 2027 too.
    expect(rot.alertFor('bed-A2', 'var-leek', 2028)?.lastSeason).toBe(2027);
  });

  it('refuses, without writing, a season that is not the next one', async () => {
    await expect(openSeason(store, 2029, [], '2026-12-12')).rejects.toThrow();
    expect((await store.getPreferences()).openedSeason).toBeNull();
    // Once 2027 is opened in December, 2028 waits for 1 January.
    await openSeason(store, 2027, [], '2026-12-12');
    await expect(openSeason(store, 2028, [], '2026-12-20')).rejects.toThrow();
    await openSeason(store, 2028, [], '2027-11-30');
    expect((await store.getPreferences()).openedSeason).toBe(2028);
  });

  it('a damaged season in the preferences counts as none', async () => {
    await db.settings.put({ ...(await store.getPreferences()), openedSeason: 'x' as unknown as number });
    expect((await store.getPreferences()).openedSeason).toBeNull();
  });
});
