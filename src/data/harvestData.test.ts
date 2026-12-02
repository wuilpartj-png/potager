import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { filterHarvests, formatTotals, harvestChoices, harvestRows, harvestTotals, lastUnit } from '../domain/harvest.ts';
import { PotagerDatabase } from './db.ts';
import { addHarvest, deleteHarvest } from './harvestData.ts';
import { DataStore } from './store.ts';
import { sampleSnapshot } from './testData.ts';

let db: PotagerDatabase;
let store: DataStore;
let clock = 1_000;

beforeEach(async () => {
  db = new PotagerDatabase(`test-${crypto.randomUUID()}`);
  store = new DataStore(db, () => clock);
  const snapshot = sampleSnapshot();
  // A second invented crop: lettuces on A1, counted in pieces.
  snapshot.species.push({ ...snapshot.species[0]!, id: 'sp-lettuce', name: 'Laitue', icon: 'lettuce' });
  snapshot.varieties.push({ id: 'var-lettuce', updatedAt: 1, speciesId: 'sp-lettuce', name: 'Non précisée', notes: '' });
  snapshot.plantings.push({ ...snapshot.plantings[0]!, id: 'pl-lettuce', varietyId: 'var-lettuce', startOn: '2026-06-01' });
  snapshot.harvests = [];
  await store.replaceAll(snapshot, { changedAt: 1, notify: false });
});

afterEach(async () => {
  await db.delete();
});

describe('harvests in the database', () => {
  it('adds a harvest and records the change', async () => {
    clock = 2_000;
    const id = await addHarvest(store, { plantingId: 'pl-1', harvestedOn: '2026-08-02', quantity: 1.8, unit: 'kg', note: ' Pour la soupe ' });
    expect(await db.harvests.get(id)).toMatchObject({ quantity: 1.8, unit: 'kg', note: 'Pour la soupe', updatedAt: 2_000 });
    expect(await store.lastChangeAt()).toBe(2_000);
  });

  it('refuses, without writing, an impossible harvest', async () => {
    await expect(addHarvest(store, { plantingId: 'pl-1', harvestedOn: '2026-02-30', quantity: 1, unit: 'kg', note: '' })).rejects.toThrow();
    await expect(addHarvest(store, { plantingId: 'pl-1', harvestedOn: '2026-08-02', quantity: 0, unit: 'kg', note: '' })).rejects.toThrow();
    await expect(addHarvest(store, { plantingId: 'unknown', harvestedOn: '2026-08-02', quantity: 1, unit: 'kg', note: '' })).rejects.toThrow();
    expect(await db.harvests.count()).toBe(0);
    expect(await store.lastChangeAt()).toBe(1);
  });

  it('deletes a harvest entered by mistake', async () => {
    const id = await addHarvest(store, { plantingId: 'pl-1', harvestedOn: '2026-08-02', quantity: 1, unit: 'kg', note: '' });
    await deleteHarvest(store, id);
    expect(await db.harvests.count()).toBe(0);
  });

  it('end criterion of lot 5a: a week of test harvests is entered, and the table filters it by species', async () => {
    // One line per day, as typed in the quick entry: the unit comes back from the last one of the species (R12).
    const week: Array<[string, string, number, 'kg' | 'pieces' | null]> = [
      ['2026-08-03', 'Tomate', 1.2, 'kg'],
      ['2026-08-04', 'Laitue', 2, 'pieces'],
      ['2026-08-05', 'Tomate', 0.8, null],
      ['2026-08-06', 'Laitue', 3, null],
      ['2026-08-07', 'Tomate', 2.4, null],
      ['2026-08-08', 'Tomate', 1.6, null],
      ['2026-08-09', 'Laitue', 1, null],
    ];
    for (const [day, name, quantity, typedUnit] of week) {
      clock += 1_000;
      const data = await store.snapshot();
      // R11: the crop is chosen among those in place that day.
      const choice = harvestChoices(data, day).find((c) => c.crop.species?.name === name);
      expect(choice, `${name} in place on ${day}`).toBeDefined();
      const unit = typedUnit ?? lastUnit(choice!.crop.species?.id, data, 'kg');
      await addHarvest(store, { plantingId: choice!.crop.planting.id, harvestedOn: day, quantity, unit, note: '' });
    }

    const data = await store.snapshot();
    const rows = harvestRows(data);
    expect(rows).toHaveLength(7);
    const tomatoes = filterHarvests(rows, { season: 2026, speciesId: 'sp-tomato' });
    expect(tomatoes.map((r) => r.harvest.harvestedOn)).toEqual(['2026-08-08', '2026-08-07', '2026-08-05', '2026-08-03']);
    expect(formatTotals(harvestTotals(tomatoes.map((r) => r.harvest)))).toBe('6 kg');
    const lettuces = filterHarvests(rows, { season: 2026, speciesId: 'sp-lettuce' });
    expect(lettuces.every((r) => r.harvest.unit === 'pieces')).toBe(true);
    expect(formatTotals(harvestTotals(lettuces.map((r) => r.harvest)))).toBe('6 pièces');
  });
});
