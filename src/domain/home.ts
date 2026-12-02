/**
 * Home screen (docs/cahier-des-charges.md › Accueil, mockup: Accueil): what to do soon and what is
 * on the beds on a given day.
 *
 * - To do soon: the batches to transplant, then the batches ready to plant (transplanted, with plants
 *   left to place, R9). A batch sown after that day does not count yet.
 * - In place: the crops on their bed that day (started, not ended). A crop on a bed taken off the plan
 *   shows on the beds that replace it (R5, R13).
 */
import type { Bed, Family, Id, IsoDate, Planting, SowingBatch, Species, Variety } from './model.ts';
import { inPlaceOn, rotation } from './rotation.ts';
import { batchProgress, type BatchProgress } from './sowing.ts';

export interface HomeInput {
  /** Every bed, archived ones included: they carry the history of the beds that replace them (R5). */
  beds: Bed[];
  plantings: Planting[];
  batches: SowingBatch[];
  varieties: Variety[];
  species: Species[];
  families: Family[];
  /** The day shown, usually today. */
  on: IsoDate;
}

/** A sowing batch with something to do. */
export interface BatchToDo {
  batch: SowingBatch;
  progress: BatchProgress;
  variety: Variety | undefined;
  species: Species | undefined;
}

/** A crop on its bed on the day shown. */
export interface CropInPlace {
  planting: Planting;
  variety: Variety | undefined;
  species: Species | undefined;
  family: Family | undefined;
  /**
   * Beds in use that carry it: its own bed, or the beds that replace it (R5). Its own bed alone when
   * it was taken off the plan without being replaced; empty when the bed is unknown.
   */
  beds: Bed[];
}

export interface HomeSummary {
  /** Batches to transplant, oldest sowing first. */
  toTransplant: BatchToDo[];
  /** Transplanted batches with plants left to place, oldest transplanting first. */
  readyToPlant: BatchToDo[];
  /** Crops on their bed that day, by bed code (A2 before A10), then by start date. */
  inPlace: CropInPlace[];
  /** Crops in place on each bed in use, by start date: for the preview of the garden. */
  byBed: Map<Id, CropInPlace[]>;
}

/** What the home screen shows on a day: batches to look after and crops in place. */
export function homeSummary(input: HomeInput): HomeSummary {
  const varieties = new Map(input.varieties.map((v) => [v.id, v]));
  const species = new Map(input.species.map((s) => [s.id, s]));
  const families = new Map(input.families.map((f) => [f.id, f]));

  const toTransplant: BatchToDo[] = [];
  const readyToPlant: BatchToDo[] = [];
  for (const batch of input.batches) {
    if (batch.sownOn > input.on) continue;
    const progress = batchProgress(batch, input.plantings);
    const variety = varieties.get(batch.varietyId);
    const todo = { batch, progress, variety, species: variety && species.get(variety.speciesId) };
    if (progress.status === 'to-transplant') toTransplant.push(todo);
    else if (progress.status === 'ready') readyToPlant.push(todo);
  }
  toTransplant.sort((a, b) => a.batch.sownOn.localeCompare(b.batch.sownOn) || a.batch.id.localeCompare(b.batch.id));
  readyToPlant.sort(
    (a, b) => (a.batch.transplantedOn ?? '').localeCompare(b.batch.transplantedOn ?? '') || a.batch.id.localeCompare(b.batch.id),
  );

  // Each bed in use, with the beds it replaces (R5): a crop on any of them is on this bed.
  const lineage = rotation({ ...input, currentSeason: Number(input.on.slice(0, 4)) }).lineage;
  const bedsInUse = input.beds.filter((b) => !b.archived);
  const carriers = new Map<Id, Bed[]>();
  for (const bed of bedsInUse) {
    for (const id of lineage(bed.id)) carriers.set(id, [...(carriers.get(id) ?? []), bed]);
  }
  const bedsById = new Map(input.beds.map((b) => [b.id, b]));

  const inPlace: CropInPlace[] = input.plantings
    .filter((p) => inPlaceOn(p, input.on))
    .sort((a, b) => a.startOn.localeCompare(b.startOn) || a.id.localeCompare(b.id))
    .map((planting) => {
      const variety = varieties.get(planting.varietyId);
      const sp = variety && species.get(variety.speciesId);
      const own = bedsById.get(planting.bedId);
      // A bed in use carries its own crops; an archived one passes them to the beds that replace it.
      const beds = own && !own.archived ? [own] : [...(carriers.get(planting.bedId) ?? (own ? [own] : []))].sort(byCode);
      return { planting, variety, species: sp, family: sp && families.get(sp.familyId), beds };
    });

  const byBed = new Map<Id, CropInPlace[]>();
  for (const crop of inPlace) {
    for (const bed of crop.beds) if (!bed.archived) byBed.set(bed.id, [...(byBed.get(bed.id) ?? []), crop]);
  }

  // Stable sort: crops of the same bed keep their start order.
  inPlace.sort((a, b) => {
    if (!a.beds[0] || !b.beds[0]) return a.beds[0] ? -1 : b.beds[0] ? 1 : 0;
    return byCode(a.beds[0], b.beds[0]);
  });

  return { toTransplant, readyToPlant, inPlace, byBed };
}

/** A1, A2… A10, B1: codes in natural order. */
export function byCode(a: Pick<Bed, 'code'>, b: Pick<Bed, 'code'>): number {
  return a.code.localeCompare(b.code, 'fr', { numeric: true, sensitivity: 'base' });
}
