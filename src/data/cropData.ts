import { movedSlots, shareOfSlots } from '../domain/bedSlots.ts';
import { UNSPECIFIED_VARIETY, batchProgress, endDateError, isCount, isIsoDate, startDateError } from '../domain/sowing.ts';
import { newId, type Id, type IsoDate, type Planting, type SowingBatch } from '../domain/model.ts';
import type { PotagerDatabase } from './db.ts';
import type { DataStore } from './store.ts';

/**
 * Changes of the sowing batches and of the crops placed on beds (lot 4). Each one goes through
 * commit(). They are not part of the plan history: "Annuler" of the plan does not touch them.
 */

/** The crop, by its species and the name of its variety (blank: "Non précisée"). */
export interface CropChoice {
  speciesId: Id;
  varietyName: string;
}

export type BatchInput = Omit<SowingBatch, 'id' | 'updatedAt' | 'varietyId' | 'transplantedOn' | 'plantsTransplanted' | 'losses'> &
  CropChoice;

export type PlantingInput = Omit<Planting, 'id' | 'updatedAt' | 'varietyId' | 'slots'> & { slots?: number[] } & ({ varietyId: Id } | CropChoice);

/** The screens check what is typed; this refuses, without writing, what would break the count of plants (R9). */
function check(ok: boolean, what: string): void {
  if (!ok) throw new RangeError(`Invalid ${what}`);
}

/** The variety of that name in the species (case and spaces ignored), created when missing. */
async function varietyFor(db: PotagerDatabase, choice: CropChoice, now: number): Promise<Id> {
  const name = choice.varietyName.trim() || UNSPECIFIED_VARIETY;
  const key = name.toLocaleLowerCase('fr-FR');
  const known = (await db.varieties.where('speciesId').equals(choice.speciesId).toArray()).find(
    (v) => v.name.trim().toLocaleLowerCase('fr-FR') === key,
  );
  if (known) return known.id;
  const id = newId();
  await db.varieties.put({ id, updatedAt: now, speciesId: choice.speciesId, name, notes: '' });
  return id;
}

/** "Nouveau semis" (id omitted) or changes of a batch. Returns its id. */
export async function saveBatch(store: DataStore, input: BatchInput & { id?: Id | undefined }): Promise<Id> {
  check(isIsoDate(input.sownOn) && isCount(input.seedsSown, 1), 'batch');
  const { db } = store;
  return store.commit([db.varieties, db.sowingBatches], async (now) => {
    const varietyId = await varietyFor(db, input, now);
    const id = input.id ?? newId();
    const before = input.id ? await db.sowingBatches.get(input.id) : undefined;
    await db.sowingBatches.put({
      id,
      updatedAt: now,
      varietyId,
      sownOn: input.sownOn,
      place: input.place,
      container: input.container,
      seedsSown: input.seedsSown,
      toTransplant: input.toTransplant,
      // Kept when "to transplant" is unticked: ticking it again gives them back (batchProgress ignores them meanwhile).
      transplantedOn: before?.transplantedOn ?? null,
      plantsTransplanted: before?.plantsTransplanted ?? null,
      losses: before?.losses ?? 0,
      notes: input.notes,
    });
    return id;
  });
}

/**
 * "Repiquer": the plants transplanted are counted again (R9). Losses noted before are part of
 * that count, so they go back to 0.
 */
export async function transplantBatch(store: DataStore, id: Id, on: IsoDate, plants: number): Promise<void> {
  check(isIsoDate(on) && isCount(plants), 'transplanting');
  const { db } = store;
  return store.commit([db.sowingBatches], async (now) => {
    const batch = await db.sowingBatches.get(id);
    if (batch) {
      await db.sowingBatches.put({ ...batch, toTransplant: true, transplantedOn: on, plantsTransplanted: plants, losses: 0, updatedAt: now });
    }
  });
}

/** "Noter une perte de plants" (R9). */
export async function recordLoss(store: DataStore, id: Id, plants: number): Promise<void> {
  check(isCount(plants, 1), 'loss');
  const { db } = store;
  return store.commit([db.sowingBatches], async (now) => {
    const batch = await db.sowingBatches.get(id);
    if (batch) await db.sowingBatches.put({ ...batch, losses: Math.max(0, batch.losses + plants), updatedAt: now });
  });
}

export function updateBatchNotes(store: DataStore, id: Id, notes: string): Promise<void> {
  const { db } = store;
  return store.commit([db.sowingBatches], async (now) => {
    const batch = await db.sowingBatches.get(id);
    if (batch && batch.notes !== notes) await db.sowingBatches.put({ ...batch, notes, updatedAt: now });
  });
}

/** Deletes a batch with no crop placed from it. Returns false, and changes nothing, otherwise. */
export async function deleteBatch(store: DataStore, id: Id): Promise<boolean> {
  const { db } = store;
  if ((await db.plantings.where('batchId').equals(id).count()) > 0) return false;
  await store.commit([db.sowingBatches], () => db.sowingBatches.delete(id));
  return true;
}

/** Places a crop on a bed ("mise en place"), from a batch, a direct sowing or bought plants (R10). */
export async function addPlanting(store: DataStore, input: PlantingInput): Promise<Id> {
  check(
    isIsoDate(input.startOn) &&
      (input.endOn === null || endDateError(input, input.endOn) === null) &&
      (input.plantCount === null || isCount(input.plantCount, 1)),
    'planting',
  );
  const { db } = store;
  return store.commit([db.varieties, db.plantings], async (now) => {
    const varietyId = 'varietyId' in input ? input.varietyId : await varietyFor(db, input, now);
    const id = newId();
    await db.plantings.put({
      id,
      updatedAt: now,
      varietyId,
      bedId: input.bedId,
      origin: input.origin,
      batchId: input.origin === 'batch' ? input.batchId : null,
      startOn: input.startOn,
      endOn: input.endOn,
      share: input.share,
      plantCount: input.plantCount,
      placedDespiteAlert: input.placedDespiteAlert,
      slots: input.slots ?? [],
    });
    return id;
  });
}

/** "Terminer la culture": it leaves the bed on that day (null puts it back in place). */
export function endPlanting(store: DataStore, id: Id, endOn: IsoDate | null): Promise<void> {
  const { db } = store;
  return store.commit([db.plantings], async (now) => {
    const planting = await db.plantings.get(id);
    if (!planting) return;
    check(endOn === null || endDateError(planting, endOn) === null, 'end date');
    await db.plantings.put({ ...planting, endOn, updatedAt: now });
  });
}

/** "Changer la date de plantation". The rotations and the history follow: they are worked out from it. */
export function changePlantingStart(store: DataStore, id: Id, startOn: IsoDate, today: IsoDate): Promise<void> {
  const { db } = store;
  return store.commit([db.plantings, db.harvests, db.sowingBatches], async (now) => {
    const planting = await db.plantings.get(id);
    if (!planting) return;
    const harvestDays = (await db.harvests.where('plantingId').equals(id).toArray()).map((h) => h.harvestedOn).sort();
    const batch = planting.batchId ? await db.sowingBatches.get(planting.batchId) : undefined;
    const limits = { today, endOn: planting.endOn, firstHarvestOn: harvestDays[0] ?? null, sownOn: batch?.sownOn ?? null };
    check(startDateError(startOn, limits) === null, 'start date');
    await db.plantings.put({ ...planting, startOn, updatedAt: now });
  });
}

/** Deletes a crop entered by mistake. Returns false, and changes nothing, when it has harvests. */
export async function deletePlanting(store: DataStore, id: Id): Promise<boolean> {
  const { db } = store;
  if ((await db.harvests.where('plantingId').equals(id).count()) > 0) return false;
  await store.commit([db.plantings], () => db.plantings.delete(id));
  return true;
}

/** Plants put on places of a bed (lot P2): by drag and drop, or "x plants de …". */
export interface SlotPlacement {
  bedId: Id;
  speciesId: Id;
  /** Free places of the bed grid. */
  slots: number[];
  on: IsoDate;
  /** Places of the bed grid, for the share of the bed (R8). */
  total: number;
  /** R3: a new crop placed although the rotation alert was shown. */
  placedDespiteAlert: boolean;
}

/**
 * Puts plants of a species on places of a bed. A crop of that species already in place on the bed
 * (not ended) is completed; otherwise a crop is created, from the latest batch of the species that
 * still has plants (R9), else as bought plants ("Non précisée" variety).
 */
export async function placeInSlots(store: DataStore, input: SlotPlacement): Promise<{ plantingId: Id; created: boolean }> {
  check(isIsoDate(input.on) && input.slots.length > 0 && input.slots.every((s) => Number.isInteger(s) && s >= 0), 'places');
  const { db } = store;
  return store.commit([db.varieties, db.plantings, db.sowingBatches], async (now) => {
    const varietyIds = new Set((await db.varieties.where('speciesId').equals(input.speciesId).toArray()).map((v) => v.id));
    const plantings = await db.plantings.toArray();
    const existing = plantings
      .filter((p) => p.bedId === input.bedId && varietyIds.has(p.varietyId) && p.endOn === null && p.startOn <= input.on)
      .sort((a, b) => b.slots.length - a.slots.length || b.startOn.localeCompare(a.startOn))[0];
    if (existing) {
      const slots = [...new Set([...existing.slots, ...input.slots])].sort((a, b) => a - b);
      const added = slots.length - existing.slots.length;
      await db.plantings.put({
        ...existing,
        slots,
        plantCount: (existing.plantCount ?? existing.slots.length) + added,
        share: shareOfSlots(slots.length, input.total),
        updatedAt: now,
      });
      return { plantingId: existing.id, created: false };
    }
    const batch = (await db.sowingBatches.toArray())
      .filter((b) => varietyIds.has(b.varietyId) && b.sownOn <= input.on && batchProgress(b, plantings).remaining > 0)
      .sort((a, b) => b.sownOn.localeCompare(a.sownOn))[0];
    const id = newId();
    await db.plantings.put({
      id,
      updatedAt: now,
      varietyId: batch ? batch.varietyId : await varietyFor(db, { speciesId: input.speciesId, varietyName: '' }, now),
      bedId: input.bedId,
      origin: batch ? 'batch' : 'bought',
      batchId: batch?.id ?? null,
      startOn: input.on,
      endOn: null,
      share: shareOfSlots(input.slots.length, input.total),
      plantCount: input.slots.length,
      placedDespiteAlert: input.placedDespiteAlert,
      slots: [...input.slots].sort((a, b) => a - b),
    });
    return { plantingId: id, created: true };
  });
}

/**
 * "Récolter le légume ?" (lot P2): the plant leaves its place. The count of plants placed stays
 * (R9); the last plant ends the crop on that day, and it stays in the history of the bed.
 */
export function harvestSlot(store: DataStore, plantingId: Id, slot: number, on: IsoDate): Promise<{ ended: boolean }> {
  const { db } = store;
  return store.commit([db.plantings], async (now) => {
    const planting = await db.plantings.get(plantingId);
    if (!planting || !planting.slots.includes(slot)) return { ended: false };
    const slots = planting.slots.filter((s) => s !== slot);
    const ended = slots.length === 0 && planting.endOn === null;
    const endOn = ended ? (planting.startOn > on ? planting.startOn : on) : planting.endOn;
    await db.plantings.put({ ...planting, slots, endOn, updatedAt: now });
    return { ended };
  });
}

/** "Déplacer le légume ?" (lot P2): a plant goes to a free place of its bed. */
export function moveSlot(store: DataStore, plantingId: Id, from: number, to: number): Promise<boolean> {
  check(Number.isInteger(to) && to >= 0, 'places');
  const { db } = store;
  return store.commit([db.plantings], async (now) => {
    const planting = await db.plantings.get(plantingId);
    if (!planting || !planting.slots.includes(from) || planting.slots.includes(to)) return false;
    await db.plantings.put({ ...planting, slots: movedSlots(planting.slots, from, to), updatedAt: now });
    return true;
  });
}
