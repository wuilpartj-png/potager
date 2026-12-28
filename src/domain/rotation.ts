/**
 * Crop rotation (docs/cahier-des-charges.md › Règles métier, lot 4).
 *
 * - R1: the families of a bed in a season are those of all its crops of that season.
 * - R2: placing a crop whose family came back too early gives a detailed alert.
 * - R3: the alert warns, it never blocks (Planting.placedDespiteAlert keeps the trace).
 * - R4: perennial crops, and families with no delay, stay out of rotation.
 * - R5, R13: a bed takes over the history of the beds it replaces, at any depth.
 * - R7: a season is a calendar year; a crop spanning two years counts in both.
 *
 * A family with a delay of D years, present on a bed in year Y, may come back in year Y + D.
 */
import type { Bed, Family, Id, IsoDate, Planting, Species, Variety } from './model.ts';

export interface RotationInput {
  beds: Bed[];
  plantings: Planting[];
  varieties: Variety[];
  species: Species[];
  families: Family[];
  /** Season of today: a crop with no end date is still in place and counts up to it (R7). */
  currentSeason: number;
}

/** A crop of a bed in a given season. */
export interface BedCrop {
  planting: Planting;
  variety: Variety;
  species: Species;
  family: Family;
  /** Started in an earlier season (R7). */
  fromBefore: boolean;
  /** Goes on into the next season (R7). */
  goesOn: boolean;
  /** R4: perennial, or a family with no delay. */
  outOfRotation: boolean;
}

/** R2: a family that cannot come back yet on a bed. */
export interface RotationAlert {
  family: Family;
  /** Last season the family grew on the bed. */
  lastSeason: number;
  /** Delay of the family, in years. */
  returnYears: number;
  /** First season it may come back: lastSeason + returnYears. */
  returnSeason: number;
}

/** Colour of a bed while placing a crop (mockup: Plan, Cultiver). */
export type PlacementStatus = 'free' | 'too-early' | 'occupied';

export interface Placement {
  status: PlacementStatus;
  alert: RotationAlert | null;
  /** Crops already in place on the bed on that day. */
  inPlace: Planting[];
}

export interface Rotation {
  /** R5, R13: the bed and every bed it replaces, whatever the depth. */
  lineage(bedId: Id): Id[];
  /** R1, R7: the crops of a bed in a season, with the history of the beds it replaces. */
  crops(bedId: Id, season: number): BedCrop[];
  /** R1: the families of a bed in a season that count for the rotation (R4), in order of appearance. */
  families(bedId: Id, season: number): Family[];
  /** R2: the families grown before `season` that cannot come back yet, latest return first. */
  blockedFamilies(bedId: Id, season: number): RotationAlert[];
  /** R2, R4: the alert for a variety placed in `season`; null if the rotation allows it or it is out of rotation. */
  alertFor(bedId: Id, varietyId: Id, season: number): RotationAlert | null;
  /** While placing a variety on a day: too early (R2) first, then already in place, else free. */
  placement(bedId: Id, varietyId: Id, on: IsoDate): Placement;
}

export function seasonOf(date: IsoDate): number {
  return Number(date.slice(0, 4));
}

/** R7: the seasons a crop covers. With no end date, it runs up to the current season. */
export function plantingSeasons(planting: Pick<Planting, 'startOn' | 'endOn'>, currentSeason: number): number[] {
  const first = seasonOf(planting.startOn);
  const last = planting.endOn ? seasonOf(planting.endOn) : Math.max(first, currentSeason);
  const seasons: number[] = [];
  for (let s = first; s <= last; s++) seasons.push(s);
  return seasons;
}

/** True when the crop is on its bed on that day. */
export function inPlaceOn(planting: Pick<Planting, 'startOn' | 'endOn'>, on: IsoDate): boolean {
  return planting.startOn <= on && (planting.endOn === null || planting.endOn >= on);
}

/** True when the crop is only planned: its start is still to come. */
export function isPlanned(planting: Pick<Planting, 'startOn'>, today: IsoDate): boolean {
  return planting.startOn > today;
}

export function rotation(input: RotationInput): Rotation {
  const bedsById = new Map(input.beds.map((b) => [b.id, b]));
  const varieties = new Map(input.varieties.map((v) => [v.id, v]));
  const species = new Map(input.species.map((s) => [s.id, s]));
  const families = new Map(input.families.map((f) => [f.id, f]));

  function describe(varietyId: Id): { variety: Variety; species: Species; family: Family } | null {
    const variety = varieties.get(varietyId);
    const sp = variety && species.get(variety.speciesId);
    const family = sp && families.get(sp.familyId);
    return variety && sp && family ? { variety, species: sp, family } : null;
  }

  function isOutOfRotation(sp: Species, family: Family): boolean {
    return sp.perennial || family.returnYears === null;
  }

  function lineage(bedId: Id): Id[] {
    const seen = new Set<Id>();
    const todo = [bedId];
    while (todo.length > 0) {
      const id = todo.pop() as Id;
      if (seen.has(id)) continue;
      seen.add(id);
      todo.push(...(bedsById.get(id)?.replacesBedIds ?? []));
    }
    return [...seen];
  }

  /** Every crop of the bed and its ancestors, with the seasons it covers. */
  function history(bedId: Id): Array<{ crop: Omit<BedCrop, 'fromBefore' | 'goesOn'>; seasons: number[] }> {
    const ids = new Set(lineage(bedId));
    const result: Array<{ crop: Omit<BedCrop, 'fromBefore' | 'goesOn'>; seasons: number[] }> = [];
    for (const planting of input.plantings) {
      if (!ids.has(planting.bedId)) continue;
      const found = describe(planting.varietyId);
      if (!found) continue;
      result.push({
        crop: { planting, ...found, outOfRotation: isOutOfRotation(found.species, found.family) },
        seasons: plantingSeasons(planting, input.currentSeason),
      });
    }
    return result;
  }

  function crops(bedId: Id, season: number): BedCrop[] {
    return history(bedId)
      .filter(({ seasons }) => seasons.includes(season))
      .map(({ crop, seasons }) => ({
        ...crop,
        fromBefore: Math.min(...seasons) < season,
        goesOn: Math.max(...seasons) > season,
      }))
      .sort((a, b) => a.planting.startOn.localeCompare(b.planting.startOn));
  }

  function familiesOf(bedId: Id, season: number): Family[] {
    const result: Family[] = [];
    for (const crop of crops(bedId, season)) {
      if (!crop.outOfRotation && !result.includes(crop.family)) result.push(crop.family);
    }
    return result;
  }

  function blockedFamilies(bedId: Id, season: number): RotationAlert[] {
    const last = new Map<Id, { family: Family; season: number }>();
    for (const { crop, seasons } of history(bedId)) {
      if (crop.outOfRotation) continue;
      const before = seasons.filter((s) => s < season);
      if (before.length === 0) continue;
      const latest = Math.max(...before);
      const known = last.get(crop.family.id);
      if (!known || known.season < latest) last.set(crop.family.id, { family: crop.family, season: latest });
    }
    const alerts: RotationAlert[] = [];
    for (const { family, season: lastSeason } of last.values()) {
      const returnYears = family.returnYears as number;
      const returnSeason = lastSeason + returnYears;
      if (season < returnSeason) alerts.push({ family, lastSeason, returnYears, returnSeason });
    }
    return alerts.sort((a, b) => b.returnSeason - a.returnSeason || a.family.commonName.localeCompare(b.family.commonName));
  }

  function alertFor(bedId: Id, varietyId: Id, season: number): RotationAlert | null {
    const found = describe(varietyId);
    if (!found || isOutOfRotation(found.species, found.family)) return null;
    return blockedFamilies(bedId, season).find((a) => a.family.id === found.family.id) ?? null;
  }

  function placement(bedId: Id, varietyId: Id, on: IsoDate): Placement {
    const ids = new Set(lineage(bedId));
    const inPlace = input.plantings.filter((p) => ids.has(p.bedId) && inPlaceOn(p, on));
    const alert = alertFor(bedId, varietyId, seasonOf(on));
    const status: PlacementStatus = alert ? 'too-early' : inPlace.length > 0 ? 'occupied' : 'free';
    return { status, alert, inPlace };
  }

  return { lineage, crops, families: familiesOf, blockedFamilies, alertFor, placement };
}

/** "de tomate", "d'ail", "d'échalote". */
function of(name: string): string {
  const lower = name.toLocaleLowerCase('fr-FR');
  return /^[aeiouyàâäéèêëîïôöûü]/.test(lower) ? `d'${lower}` : `de ${lower}`;
}

/**
 * R2, in the words of DESIGN.md › Alertes de rotation: "Pas de tomate ici cette année.",
 * then "Des Solanacées y ont poussé en 2026. Attends 2030 pour y revenir."
 */
export function alertSentences(
  alert: RotationAlert,
  speciesName: string,
  season: number,
  currentSeason: number,
): { title: string; detail: string } {
  const when = season === currentSeason ? 'cette année' : `en ${season}`;
  return {
    title: `Pas ${of(speciesName)} ici ${when}.`,
    detail: `Des ${alert.family.commonName} y ont poussé en ${alert.lastSeason}. Attends ${alert.returnSeason} pour y revenir.`,
  };
}
