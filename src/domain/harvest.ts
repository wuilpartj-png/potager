/**
 * Harvests (docs/cahier-des-charges.md › Récoltes, mockup: Recoltes).
 *
 * - R11: entering a harvest only offers the crops in place on the chosen day.
 * - R12: the unit remembers the last one used for each species. Weights and counts are totalled
 *   apart, without conversion: grams join the kilos (same measure), pieces and bunches stay apart.
 */
import { homeSummary, type CropInPlace, type HomeInput } from './home.ts';
import type { Bed, Harvest, HarvestUnit, Id, IsoDate, Planting, Species, Variety } from './model.ts';
import { cropName, isIsoDate } from './sowing.ts';

export const UNITS: readonly HarvestUnit[] = ['kg', 'g', 'pieces', 'bunches'];

/** Label of the unit in the unit list. */
export const UNIT_LABELS: Record<HarvestUnit, string> = {
  kg: 'kg',
  g: 'g',
  pieces: 'pièces',
  bunches: 'bottes',
};

/** "1,8 kg", "250 g", "1 pièce", "3 bottes". */
export function formatQuantity(quantity: number, unit: HarvestUnit): string {
  const text = quantity.toLocaleString('fr-FR', { maximumFractionDigits: unit === 'kg' ? 3 : 2 });
  if (unit === 'pieces') return `${text} ${quantity > 1 ? 'pièces' : 'pièce'}`;
  if (unit === 'bunches') return `${text} ${quantity > 1 ? 'bottes' : 'botte'}`;
  return `${text} ${unit}`;
}

/** A quantity that can be saved: more than 0, at most 100 000. */
export function isQuantity(value: number): boolean {
  return Number.isFinite(value) && value > 0 && value <= 100_000;
}

/** What is wrong with a harvest about to be saved, or null. */
export function harvestError(input: { harvestedOn: string; quantity: number | null }, today: IsoDate): string | null {
  if (!isIsoDate(input.harvestedOn)) return 'Choisis une date.';
  if (input.harvestedOn > today) return "La date ne peut pas être après aujourd'hui.";
  if (input.quantity === null || !isQuantity(input.quantity)) return 'Écris une quantité plus grande que 0, par exemple 1,5.';
  return null;
}

/** A crop offered when entering a harvest (R11). */
export interface HarvestChoice {
  crop: CropInPlace;
  /** "Poireau Bleu de Solaise · D1". */
  label: string;
}

/** R11: the crops in place on that day, by name then bed code (typing a letter finds the crop). */
export function harvestChoices(input: Omit<HomeInput, 'batches' | 'on'>, on: IsoDate): HarvestChoice[] {
  if (!isIsoDate(on)) return [];
  return homeSummary({ ...input, batches: [], on })
    .inPlace.map((crop) => {
      const codes = crop.beds.map((b) => b.code).join(', ');
      const name = cropName(crop.species, crop.variety);
      return { crop, label: codes ? `${name} · ${codes}` : name };
    })
    .sort((a, b) => a.label.localeCompare(b.label, 'fr', { numeric: true, sensitivity: 'base' }));
}

/**
 * R12: the unit of the harvest of that species saved last; the default unit when it has none.
 * "Saved last" is the latest change date, so a harvest entered today for last week still counts.
 */
export function lastUnit(
  speciesId: Id | undefined,
  data: { harvests: Harvest[]; plantings: Planting[]; varieties: Variety[] },
  fallback: HarvestUnit,
): HarvestUnit {
  if (!speciesId) return fallback;
  const varieties = new Set(data.varieties.filter((v) => v.speciesId === speciesId).map((v) => v.id));
  const plantings = new Set(data.plantings.filter((p) => varieties.has(p.varietyId)).map((p) => p.id));
  let last: Harvest | undefined;
  for (const h of data.harvests) {
    if (!plantings.has(h.plantingId)) continue;
    if (!last || h.updatedAt > last.updatedAt || (h.updatedAt === last.updatedAt && h.harvestedOn > last.harvestedOn)) last = h;
  }
  return last?.unit ?? fallback;
}

/** R12: weights in kilos (grams included), pieces and bunches apart. */
export interface HarvestTotals {
  kg: number;
  pieces: number;
  bunches: number;
}

export function harvestTotals(harvests: Pick<Harvest, 'quantity' | 'unit'>[]): HarvestTotals {
  const totals: HarvestTotals = { kg: 0, pieces: 0, bunches: 0 };
  for (const h of harvests) {
    if (h.unit === 'kg') totals.kg += h.quantity;
    else if (h.unit === 'g') totals.kg += h.quantity / 1000;
    else totals[h.unit] += h.quantity;
  }
  // Sums of decimals: 0.1 + 0.2 must show 0,3.
  totals.kg = Math.round(totals.kg * 1000) / 1000;
  return totals;
}

/** "4,2 kg + 6 pièces + 2 bottes", only the units used; "rien" when empty. */
export function formatTotals(totals: HarvestTotals): string {
  const parts: string[] = [];
  if (totals.kg > 0) parts.push(formatQuantity(Math.round(totals.kg * 10) / 10 || totals.kg, 'kg'));
  if (totals.pieces > 0) parts.push(formatQuantity(totals.pieces, 'pieces'));
  if (totals.bunches > 0) parts.push(formatQuantity(totals.bunches, 'bunches'));
  return parts.length ? parts.join(' + ') : 'rien';
}

/** A harvest with what the table shows. */
export interface HarvestRow {
  harvest: Harvest;
  planting: Planting | undefined;
  species: Species | undefined;
  /** "Tomate Cœur de bœuf". */
  name: string;
  /** Code of the bed the crop was placed on ("" when unknown). */
  bedCode: string;
}

export interface HarvestFilter {
  season?: number | undefined;
  speciesId?: Id | undefined;
  bedCode?: string | undefined;
  /** 1 to 12. */
  month?: number | undefined;
}

/** Harvests with their crop and bed, most recent first (same day: the one entered last first). */
export function harvestRows(data: {
  harvests: Harvest[];
  plantings: Planting[];
  beds: Bed[];
  varieties: Variety[];
  species: Species[];
}): HarvestRow[] {
  const plantings = new Map(data.plantings.map((p) => [p.id, p]));
  const beds = new Map(data.beds.map((b) => [b.id, b]));
  const varieties = new Map(data.varieties.map((v) => [v.id, v]));
  const species = new Map(data.species.map((s) => [s.id, s]));
  return data.harvests
    .map((harvest) => {
      const planting = plantings.get(harvest.plantingId);
      const variety = planting && varieties.get(planting.varietyId);
      const sp = variety && species.get(variety.speciesId);
      return {
        harvest,
        planting,
        species: sp,
        name: cropName(sp, variety),
        bedCode: (planting && beds.get(planting.bedId)?.code) ?? '',
      };
    })
    .sort(
      (a, b) =>
        b.harvest.harvestedOn.localeCompare(a.harvest.harvestedOn) ||
        b.harvest.updatedAt - a.harvest.updatedAt ||
        a.harvest.id.localeCompare(b.harvest.id),
    );
}

/** The rows that match every filter given. */
export function filterHarvests(rows: HarvestRow[], filter: HarvestFilter): HarvestRow[] {
  return rows.filter((row) => {
    const on = row.harvest.harvestedOn;
    if (filter.season !== undefined && Number(on.slice(0, 4)) !== filter.season) return false;
    if (filter.month !== undefined && Number(on.slice(5, 7)) !== filter.month) return false;
    if (filter.speciesId !== undefined && row.species?.id !== filter.speciesId) return false;
    if (filter.bedCode !== undefined && row.bedCode !== filter.bedCode) return false;
    return true;
  });
}

/** Seasons that have harvests, plus the current one, most recent first. */
export function harvestSeasons(harvests: Harvest[], currentSeason: number): number[] {
  return [...new Set([currentSeason, ...harvests.map((h) => Number(h.harvestedOn.slice(0, 4)))])].sort((a, b) => b - a);
}

/** "Dans ton jardin" of the plant page: each crop of the species, with what it gave. */
export interface SpeciesCrop {
  planting: Planting;
  variety: Variety | undefined;
  bedCode: string;
  totals: HarvestTotals;
  harvestCount: number;
}

/** The crops of a species, latest first, with their harvest totals (R12). */
export function speciesCrops(
  speciesId: Id,
  data: { harvests: Harvest[]; plantings: Planting[]; beds: Bed[]; varieties: Variety[] },
): SpeciesCrop[] {
  const varieties = new Map(data.varieties.filter((v) => v.speciesId === speciesId).map((v) => [v.id, v]));
  const beds = new Map(data.beds.map((b) => [b.id, b]));
  return data.plantings
    .filter((p) => varieties.has(p.varietyId))
    .sort((a, b) => b.startOn.localeCompare(a.startOn) || a.id.localeCompare(b.id))
    .map((planting) => {
      const own = data.harvests.filter((h) => h.plantingId === planting.id);
      return {
        planting,
        variety: varieties.get(planting.varietyId),
        bedCode: beds.get(planting.bedId)?.code ?? '',
        totals: harvestTotals(own),
        harvestCount: own.length,
      };
    });
}
