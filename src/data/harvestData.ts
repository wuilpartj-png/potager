import { UNITS, isQuantity } from '../domain/harvest.ts';
import { newId, type Harvest, type Id } from '../domain/model.ts';
import { isIsoDate } from '../domain/sowing.ts';
import type { DataStore } from './store.ts';

/** Harvests (lot 5a). Each change goes through commit(). */

export type HarvestInput = Omit<Harvest, 'id' | 'updatedAt'>;

/** Adds a harvest to a crop. The screens check what is typed; this refuses, without writing, what cannot be saved. */
export async function addHarvest(store: DataStore, input: HarvestInput): Promise<Id> {
  if (!isIsoDate(input.harvestedOn) || !isQuantity(input.quantity) || !UNITS.includes(input.unit)) {
    throw new RangeError('Invalid harvest');
  }
  const { db } = store;
  return store.commit([db.plantings, db.harvests], async (now) => {
    if (!(await db.plantings.get(input.plantingId))) throw new RangeError('Unknown crop');
    const id = newId();
    await db.harvests.put({
      id,
      updatedAt: now,
      plantingId: input.plantingId,
      harvestedOn: input.harvestedOn,
      quantity: input.quantity,
      unit: input.unit,
      note: input.note.trim(),
    });
    return id;
  });
}

/** Deletes a harvest entered by mistake. */
export function deleteHarvest(store: DataStore, id: Id): Promise<void> {
  const { db } = store;
  return store.commit([db.harvests], () => db.harvests.delete(id));
}
