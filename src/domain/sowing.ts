/**
 * Sowing batches and crops placed on beds (docs/cahier-des-charges.md › R8 to R10, mockup: Semis).
 *
 * - R8: a bed can carry several crops in a season; the share it takes is whole, 1/2, 1/3 or 1/4.
 * - R9: the number of plants is followed from end to end: seeds sown, plants transplanted, losses,
 *   plants placed. Placing more plants than remain gives a warning, never a block
 *   (decision 1 of 2 December 2026, like R3).
 * - R10: direct sowing and bought plants are created on the bed, without a batch.
 */
import type {
  BedShare,
  IsoDate,
  Planting,
  PlantingOrigin,
  SowingBatch,
  SowingContainer,
  SowingPlace,
  Species,
  Variety,
} from './model.ts';

export const PLACE_LABELS: Record<SowingPlace, string> = {
  indoors: 'intérieur',
  greenhouse: 'serre',
  outdoors: 'dehors',
};

export const CONTAINER_LABELS: Record<SowingContainer, string> = {
  tray: 'plaque',
  pots: 'godets',
  plugs: 'mottes',
};

export const SHARE_LABELS: Record<BedShare, string> = {
  whole: 'Planche entière',
  half: '1/2 planche',
  third: '1/3 planche',
  quarter: '1/4 planche',
};

export const ORIGIN_LABELS: Record<PlantingOrigin, string> = {
  batch: 'Lot de semis',
  direct: 'Semis direct',
  bought: 'Plants achetés',
};

export type BatchStatus = 'nursery' | 'to-transplant' | 'ready' | 'placed' | 'empty';

export const STATUS_LABELS: Record<BatchStatus, string> = {
  nursery: 'En pépinière',
  'to-transplant': 'À repiquer',
  ready: 'Prêt à planter',
  placed: 'Mis en place',
  empty: 'Plus de plants',
};

/** Name given to a variety left blank: the crop then shows the species alone. */
export const UNSPECIFIED_VARIETY = 'Non précisée';

/** "Tomate Cœur de bœuf", or "Tomate" when the variety is not given. */
export function cropName(species: Pick<Species, 'name'> | undefined, variety: Pick<Variety, 'name'> | undefined): string {
  const name = species?.name ?? 'Culture inconnue';
  if (!variety || variety.name === UNSPECIFIED_VARIETY || variety.name.trim() === '') return name;
  return `${name} ${variety.name}`;
}

/** "12 plants de tomate Cœur de bœuf", "1 plant d'ail": the crop keeps its variety's capitals. */
export function plantsOf(count: number, crop: string): string {
  const lower = crop.charAt(0).toLocaleLowerCase('fr-FR') + crop.slice(1);
  const of = /^[aeiouyàâäéèêëîïôöûü]/.test(lower) ? "d'" : 'de ';
  return `${count} ${count > 1 ? 'plants' : 'plant'} ${of}${lower}`;
}

export interface BatchProgress {
  status: BatchStatus;
  /** Plants raised: the transplanted ones once transplanted, else the seeds sown. */
  raised: number;
  /** Plants placed on beds. */
  placed: number;
  /** Plants still to place (R9): raised − losses − placed, never below 0. */
  remaining: number;
  /** Plantings made from the batch, oldest first. */
  plantings: Planting[];
}

/** Where a batch stands (mockup: Semis): its status and its count of plants (R9). */
export function batchProgress(batch: SowingBatch, plantings: Planting[]): BatchProgress {
  const own = plantings.filter((p) => p.batchId === batch.id).sort((a, b) => a.startOn.localeCompare(b.startOn));
  const transplanted = batch.toTransplant && batch.transplantedOn !== null && batch.plantsTransplanted !== null;
  const raised = transplanted ? (batch.plantsTransplanted as number) : batch.seedsSown;
  const placed = own.reduce((sum, p) => sum + (p.plantCount ?? 0), 0);
  const remaining = Math.max(0, raised - batch.losses - placed);
  let status: BatchStatus;
  if (remaining === 0) status = own.length > 0 ? 'placed' : 'empty';
  else if (batch.toTransplant) status = transplanted ? 'ready' : 'to-transplant';
  else status = 'nursery';
  return { status, raised, placed, remaining, plantings: own };
}

/** R9: a warning when more plants are placed than remain in the batch; null when they fit. */
export function overPlacing(remaining: number, count: number): string | null {
  if (count <= remaining) return null;
  if (remaining === 0) return 'Il ne reste plus de plants dans ce lot. Tu peux les placer quand même.';
  return `Il ne reste que ${remaining} ${remaining > 1 ? 'plants' : 'plant'} dans ce lot. Tu peux en placer plus quand même.`;
}

/** An end date before the start is refused: the crop would never have been in place. */
export function endDateError(planting: Pick<Planting, 'startOn'>, endOn: IsoDate): string | null {
  if (!isIsoDate(endOn)) return 'Choisis une date de fin.';
  if (endOn < planting.startOn) return 'La fin ne peut pas venir avant la mise en place.';
  return null;
}

/** What a new start date of a crop is checked against. */
export interface StartDateLimits {
  today: IsoDate;
  endOn: IsoDate | null;
  /** First harvest of the crop, null when none. */
  firstHarvestOn: IsoDate | null;
  /** Sowing of its batch, null for a direct sowing or bought plants. */
  sownOn: IsoDate | null;
}

/** "Changer la date de plantation": the crop must stay between its sowing, its harvests and its end. */
export function startDateError(startOn: string, { today, endOn, firstHarvestOn, sownOn }: StartDateLimits): string | null {
  if (!isIsoDate(startOn)) return 'Choisis une date de plantation.';
  // "En place" only lists the crops already started: a future one could no longer be corrected there.
  if (startOn > today) return "La plantation ne peut pas être après aujourd'hui.";
  if (endOn !== null && startOn > endOn) return 'La plantation ne peut pas venir après la fin de la culture.';
  if (firstHarvestOn !== null && startOn > firstHarvestOn) return 'La plantation ne peut pas venir après la première récolte.';
  if (sownOn !== null && startOn < sownOn) return 'La plantation ne peut pas venir avant le semis du lot.';
  return null;
}

/** A real calendar day "YYYY-MM-DD" (not "2026-02-30"). */
export function isIsoDate(value: string): value is IsoDate {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/** A whole number of plants or seeds, at least `min` (R9). */
export function isCount(value: number, min = 0): boolean {
  return Number.isInteger(value) && value >= min && value <= 100_000;
}

/** Today in local time, "YYYY-MM-DD". */
export function todayIso(now: number = Date.now()): IsoDate {
  const d = new Date(now);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Batches of a season (the year they were sown), most recent first. */
export function batchesOfSeason(batches: SowingBatch[], season: number): SowingBatch[] {
  return batches
    .filter((b) => Number(b.sownOn.slice(0, 4)) === season)
    .sort((a, b) => b.sownOn.localeCompare(a.sownOn) || a.id.localeCompare(b.id));
}

/** Seasons that have batches, plus the current one, most recent first. */
export function batchSeasons(batches: SowingBatch[], currentSeason: number): number[] {
  const seasons = new Set([currentSeason, ...batches.map((b) => Number(b.sownOn.slice(0, 4)))]);
  return [...seasons].sort((a, b) => b - a);
}
