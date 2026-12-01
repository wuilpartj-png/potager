import { newId, type Family, type Id, type Species, type Variety } from '../domain/model.ts';
import type { DataStore } from './store.ts';

/** Changes of the catalogue (families, species, varieties). Each one goes through commit(). */

export type FamilyPatch = Partial<Pick<Family, 'returnYears'>>;
export type SpeciesInput = Omit<Species, 'id' | 'updatedAt'>;
export type VarietyInput = Pick<Variety, 'speciesId' | 'name' | 'notes'>;

/** R6: the return delay of a family is editable (null = out of rotation). */
export function updateFamily(store: DataStore, id: Id, patch: FamilyPatch): Promise<void> {
  const { db } = store;
  return store.commit([db.families], async (now) => {
    const family = await db.families.get(id);
    if (family) await db.families.put({ ...family, ...patch, updatedAt: now });
  });
}

/** New species (id omitted) or the whole sheet of an existing one. Returns its id. */
export function saveSpecies(store: DataStore, input: SpeciesInput & { id?: Id | undefined }): Promise<Id> {
  const { db } = store;
  return store.commit([db.species], async (now) => {
    const id = input.id ?? newId();
    await db.species.put({ ...input, name: input.name.trim(), latinName: input.latinName.trim(), id, updatedAt: now });
    return id;
  });
}

/** Changes a few fields of a species ("Mes notes"). */
export function updateSpecies(store: DataStore, id: Id, patch: Partial<SpeciesInput>): Promise<void> {
  const { db } = store;
  return store.commit([db.species], async (now) => {
    const species = await db.species.get(id);
    if (species) await db.species.put({ ...species, ...patch, updatedAt: now });
  });
}

/** New variety (id omitted) or changes of an existing one. Returns its id. */
export function saveVariety(store: DataStore, input: VarietyInput & { id?: Id | undefined }): Promise<Id> {
  const { db } = store;
  return store.commit([db.varieties], async (now) => {
    const id = input.id ?? newId();
    await db.varieties.put({ id, updatedAt: now, speciesId: input.speciesId, name: input.name.trim(), notes: input.notes });
    return id;
  });
}

/** True when sowing batches or plantings use the variety: it then stays, with its history. */
export async function varietyInUse(store: DataStore, id: Id): Promise<boolean> {
  const { db } = store;
  return (
    (await db.sowingBatches.where('varietyId').equals(id).count()) > 0 ||
    (await db.plantings.where('varietyId').equals(id).count()) > 0
  );
}

/** Deletes a variety nobody uses. Returns false, and changes nothing, when it is in use. */
export async function deleteVariety(store: DataStore, id: Id): Promise<boolean> {
  if (await varietyInUse(store, id)) return false;
  const { db } = store;
  await store.commit([db.varieties], () => db.varieties.delete(id));
  return true;
}
