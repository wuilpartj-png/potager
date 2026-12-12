/**
 * Opening a season (docs/cahier-des-charges.md › R7, R15, lot 6b).
 *
 * - R7: a season is a calendar year. It changes by itself on 1 January.
 * - R15: "Ouvrir la saison" moves to the next season ahead of time (in December, to prepare it).
 *   Perennials and crops still in place are carried over: a crop with no end date counts in every
 *   season up to the current one (rotation.ts › plantingSeasons), so nothing is copied. The crops the
 *   user does not carry over end on 31 December of the season left. Nothing is deleted: the past
 *   season stays readable in Rotations, Semis and Récoltes.
 */
import type { IsoDate, Planting, Species, Variety } from './model.ts';
import { seasonOf } from './rotation.ts';

/** The season the app works on: the one opened ahead of time, or else the year of today. */
export function currentSeason(openedSeason: number | null, today: IsoDate): number {
  return Math.max(openedSeason ?? 0, seasonOf(today));
}

/** Last day of a season. */
export function seasonEnd(season: number): IsoDate {
  return `${season}-12-31`;
}

export interface CarriedCrop {
  planting: Planting;
  species: Species;
  variety: Variety;
}

/**
 * R15: the crops that go on from `season` into the next one: started by the end of the season and
 * not ended within it. Perennials first, then by start date.
 */
export function cropsToCarry(
  season: number,
  data: { plantings: Planting[]; varieties: Variety[]; species: Species[] },
): CarriedCrop[] {
  const varieties = new Map(data.varieties.map((v) => [v.id, v]));
  const species = new Map(data.species.map((s) => [s.id, s]));
  const end = seasonEnd(season);
  const result: CarriedCrop[] = [];
  for (const planting of data.plantings) {
    if (planting.startOn > end || (planting.endOn !== null && planting.endOn <= end)) continue;
    const variety = varieties.get(planting.varietyId);
    const sp = variety && species.get(variety.speciesId);
    if (variety && sp) result.push({ planting, species: sp, variety });
  }
  return result.sort(
    (a, b) =>
      Number(b.species.perennial) - Number(a.species.perennial) ||
      a.planting.startOn.localeCompare(b.planting.startOn) ||
      a.species.name.localeCompare(b.species.name),
  );
}
