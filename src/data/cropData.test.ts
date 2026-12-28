import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { UNSPECIFIED_VARIETY } from '../domain/sowing.ts';
import {
  addPlanting,
  changePlantingStart,
  deleteBatch,
  deletePlanting,
  endPlanting,
  harvestSlot,
  moveSlot,
  placeInSlots,
  recordLoss,
  saveBatch,
  transplantBatch,
  type BatchInput,
} from './cropData.ts';
import { PotagerDatabase } from './db.ts';
import { DataStore } from './store.ts';
import { sampleSnapshot } from './testData.ts';

let db: PotagerDatabase;
let store: DataStore;
let clock = 1_000;

beforeEach(async () => {
  db = new PotagerDatabase(`test-${crypto.randomUUID()}`);
  store = new DataStore(db, () => clock);
  await store.replaceAll(sampleSnapshot(), { changedAt: 1, notify: false });
});

afterEach(async () => {
  await db.delete();
});

const tomatoes: BatchInput = {
  speciesId: 'sp-tomato',
  varietyName: 'Variété test',
  sownOn: '2027-03-15',
  place: 'indoors',
  container: 'tray',
  seedsSown: 30,
  toTransplant: true,
  notes: '',
};

describe('sowing batches and crops in the database', () => {
  it('creates a batch on an existing variety, and records the change', async () => {
    clock = 2_000;
    const id = await saveBatch(store, tomatoes);
    expect(await db.sowingBatches.get(id)).toMatchObject({ varietyId: 'var-1', seedsSown: 30, losses: 0, transplantedOn: null });
    expect(await db.varieties.count()).toBe(1);
    expect(await store.lastChangeAt()).toBe(2_000);
  });

  it('creates the variety when it is new, or "Non précisée" when left blank', async () => {
    await saveBatch(store, { ...tomatoes, varietyName: '  cerise noire ' });
    await saveBatch(store, { ...tomatoes, varietyName: 'Cerise noire' });
    await saveBatch(store, { ...tomatoes, varietyName: '' });
    const names = (await db.varieties.toArray()).map((v) => v.name).sort();
    expect(names).toEqual(['Non précisée', 'Variété test', 'cerise noire'].sort());
    expect(names).toContain(UNSPECIFIED_VARIETY);
  });

  it('transplanting counts the plants again; losses are added', async () => {
    const id = await saveBatch(store, tomatoes);
    await recordLoss(store, id, 3);
    expect((await db.sowingBatches.get(id))?.losses).toBe(3);
    await transplantBatch(store, id, '2027-04-20', 24);
    expect(await db.sowingBatches.get(id)).toMatchObject({ transplantedOn: '2027-04-20', plantsTransplanted: 24, losses: 0 });
    await recordLoss(store, id, 2);
    expect((await db.sowingBatches.get(id))?.losses).toBe(2);
  });

  it('places a crop from a batch, then keeps the batch', async () => {
    const batchId = await saveBatch(store, tomatoes);
    const id = await addPlanting(store, {
      varietyId: 'var-1',
      bedId: 'bed-a1',
      origin: 'batch',
      batchId,
      startOn: '2027-05-12',
      endOn: null,
      share: 'half',
      plantCount: 12,
      placedDespiteAlert: true,
    });
    expect(await db.plantings.get(id)).toMatchObject({ batchId, plantCount: 12, placedDespiteAlert: true });
    expect(await deleteBatch(store, batchId)).toBe(false);
    expect(await db.sowingBatches.get(batchId)).toBeDefined();
  });

  it('places a direct sowing in the past, without a batch (R10, decision 2)', async () => {
    const id = await addPlanting(store, {
      speciesId: 'sp-tomato',
      varietyName: '',
      bedId: 'bed-a1',
      origin: 'direct',
      batchId: 'ignored',
      startOn: '2026-04-01',
      endOn: '2026-07-15',
      share: 'whole',
      plantCount: null,
      placedDespiteAlert: false,
    });
    expect(await db.plantings.get(id)).toMatchObject({ origin: 'direct', batchId: null, startOn: '2026-04-01', endOn: '2026-07-15' });
  });

  it('ends a crop, and deletes one only when it has no harvest', async () => {
    await endPlanting(store, 'pl-1', '2026-09-30');
    expect((await db.plantings.get('pl-1'))?.endOn).toBe('2026-09-30');
    expect(await deletePlanting(store, 'pl-1')).toBe(false);
    await db.harvests.clear();
    expect(await deletePlanting(store, 'pl-1')).toBe(true);
  });

  it('changes the start of a crop, even to another year, and records the change', async () => {
    clock = 3_000;
    await changePlantingStart(store, 'pl-1', '2025-05-10');
    expect(await db.plantings.get('pl-1')).toMatchObject({ startOn: '2025-05-10', plantCount: 6, updatedAt: 3_000 });
    expect(await store.lastChangeAt()).toBe(3_000);
  });

  it('moves a planned crop to another day, then back, and keeps everything else', async () => {
    const id = await addPlanting(store, {
      speciesId: 'sp-tomato', varietyName: '', bedId: 'bed-a1', origin: 'bought', batchId: null,
      startOn: '2027-05-10', endOn: null, share: 'half', plantCount: 4, placedDespiteAlert: false,
    });
    const before = await db.plantings.get(id);
    for (const startOn of ['2027-05-20', '2026-12-28', '2027-06-01']) {
      await changePlantingStart(store, id, startOn);
      expect(await db.plantings.get(id)).toEqual({ ...before, startOn });
    }
  });

  it('refuses, without writing, a start after the end or the first harvest, or before the sowing', async () => {
    const change = (id: string, on: string) => changePlantingStart(store, id, on);
    await expect(change('pl-1', '2026-02-30')).rejects.toThrow(RangeError);
    await expect(change('pl-1', '2026-08-03')).rejects.toThrow(RangeError); // harvested on 2 August
    await db.harvests.clear();
    await endPlanting(store, 'pl-1', '2026-09-30');
    await expect(change('pl-1', '2026-10-01')).rejects.toThrow(RangeError);
    expect((await db.plantings.get('pl-1'))?.startOn).toBe('2026-05-20');

    const batchId = await saveBatch(store, { ...tomatoes, toTransplant: false });
    const { plantingId } = await placeInSlots(store, { bedId: 'bed-a1', speciesId: 'sp-tomato', slots: [0], on: '2027-05-10', total: 15, placedDespiteAlert: false });
    expect((await db.plantings.get(plantingId))?.batchId).toBe(batchId);
    await expect(change(plantingId, '2027-03-14')).rejects.toThrow(RangeError);
    await change(plantingId, '2027-03-15');
    expect((await db.plantings.get(plantingId))?.startOn).toBe('2027-03-15');
  });

  it('refuses, without writing, numbers and dates that would break the count of plants', async () => {
    const id = await saveBatch(store, tomatoes);
    await expect(recordLoss(store, id, Number.NaN)).rejects.toThrow(RangeError);
    await expect(transplantBatch(store, id, '2027-02-30', 10)).rejects.toThrow(RangeError);
    await expect(saveBatch(store, { ...tomatoes, seedsSown: 0 })).rejects.toThrow(RangeError);
    await expect(endPlanting(store, 'pl-1', '2026-05-19')).rejects.toThrow(RangeError);
    expect(await db.sowingBatches.get(id)).toMatchObject({ losses: 0, transplantedOn: null });
    expect((await db.plantings.get('pl-1'))?.endOn).toBeNull();
  });

  it('keeps the transplanting when "to transplant" is unticked then ticked again', async () => {
    const id = await saveBatch(store, tomatoes);
    await transplantBatch(store, id, '2027-04-20', 24);
    await saveBatch(store, { ...tomatoes, id, toTransplant: false });
    await saveBatch(store, { ...tomatoes, id, toTransplant: true });
    expect(await db.sowingBatches.get(id)).toMatchObject({ transplantedOn: '2027-04-20', plantsTransplanted: 24 });
  });

  it('deletes an unused batch', async () => {
    const id = await saveBatch(store, tomatoes);
    expect(await deleteBatch(store, id)).toBe(true);
    expect(await db.sowingBatches.get(id)).toBeUndefined();
  });
});

describe('plants on the places of a bed (lot P2)', () => {
  const base = { bedId: 'bed-a1', speciesId: 'sp-tomato', on: '2027-05-10', total: 15, placedDespiteAlert: false };

  it('creates a crop of bought plants, then completes it', async () => {
    await endPlanting(store, 'pl-1', '2026-10-01');
    const first = await placeInSlots(store, { ...base, slots: [0] });
    expect(first.created).toBe(true);
    const second = await placeInSlots(store, { ...base, slots: [1, 2, 3, 4] });
    expect(second).toEqual({ plantingId: first.plantingId, created: false });
    expect(await db.plantings.get(first.plantingId)).toMatchObject({
      origin: 'bought',
      slots: [0, 1, 2, 3, 4],
      plantCount: 5,
      share: 'third',
      startOn: '2027-05-10',
    });
    const planting = await db.plantings.get(first.plantingId);
    expect((await db.varieties.get(planting!.varietyId))?.name).toBe(UNSPECIFIED_VARIETY);
  });

  it('takes the plants from a batch of the species that still has some (R9)', async () => {
    await endPlanting(store, 'pl-1', '2026-10-01');
    const batchId = await saveBatch(store, { ...tomatoes, toTransplant: false, seedsSown: 10 });
    const { plantingId } = await placeInSlots(store, { ...base, slots: [5, 6] });
    expect(await db.plantings.get(plantingId)).toMatchObject({ origin: 'batch', batchId, plantCount: 2 });
  });

  it('ends the crop with its last plant, and keeps the count of plants', async () => {
    await endPlanting(store, 'pl-1', '2026-10-01');
    const { plantingId } = await placeInSlots(store, { ...base, slots: [0, 1] });
    expect(await harvestSlot(store, plantingId, 0, '2027-06-01')).toEqual({ ended: false });
    expect(await db.plantings.get(plantingId)).toMatchObject({ slots: [1], endOn: null, plantCount: 2 });
    expect(await harvestSlot(store, plantingId, 1, '2027-06-02')).toEqual({ ended: true });
    expect(await db.plantings.get(plantingId)).toMatchObject({ slots: [], endOn: '2027-06-02', plantCount: 2 });
  });

  it('moves a plant to a free place, never onto a taken one', async () => {
    await endPlanting(store, 'pl-1', '2026-10-01');
    const { plantingId } = await placeInSlots(store, { ...base, slots: [0, 1] });
    expect(await moveSlot(store, plantingId, 0, 7)).toBe(true);
    expect(await db.plantings.get(plantingId)).toMatchObject({ slots: [1, 7], plantCount: 2 });
    expect(await moveSlot(store, plantingId, 1, 7)).toBe(false);
  });
});
