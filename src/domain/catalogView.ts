import type { Demand, Family, Id, Species, SpeciesKind, Variety } from './model.ts';

/** Words of the catalogue screens (mockup: Catalogue, FichePlante). */

export const KIND_LABELS: Record<SpeciesKind, string> = {
  leaf: 'Feuille',
  root: 'Racine',
  fruit: 'Fruit',
  flower: 'Fleur',
  legume: 'Légumineuse',
};

export const DEMAND_LABELS: Record<Demand, string> = {
  low: 'faible',
  medium: 'moyenne',
  high: 'forte',
};

/** "4 ans", "1 an", or "Hors rotation" (R4, R6). */
export function returnLabel(returnYears: number | null): string {
  if (returnYears === null) return 'Hors rotation';
  return `${returnYears} ${returnYears > 1 ? 'ans' : 'an'}`;
}

/** R4: a perennial crop, or a family kept out of rotation. */
export function outOfRotation(species: Species, family: Family | undefined): boolean {
  return species.perennial || family?.returnYears === null;
}

/** "Fruit · exigence forte", or "Fruit · vivace". */
export function speciesSummary(species: Species): string {
  const second = species.perennial ? 'vivace' : `exigence ${DEMAND_LABELS[species.demand]}`;
  return `${KIND_LABELS[species.kind]} · ${second}`;
}

export function countLabel(count: number, one: string, many: string): string {
  if (count === 0) return `Aucune ${one}`;
  return `${count} ${count > 1 ? many : one}`;
}

/** Lower case, without accents: "Mâche" and "mache" match. */
export function searchKey(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

export interface SpeciesFilter {
  query: string;
  familyId: Id | null;
  kind: SpeciesKind | null;
  demand: Demand | null;
}

/**
 * Species matching the filters, sorted by name. The search looks at the name, the latin
 * name and the varieties ("Nantaise" finds the carrot).
 */
export function filterSpecies(species: Species[], varieties: Variety[], filter: SpeciesFilter): Species[] {
  const query = searchKey(filter.query);
  const varietyNames = new Map<Id, string[]>();
  for (const variety of varieties) {
    const names = varietyNames.get(variety.speciesId) ?? [];
    names.push(searchKey(variety.name));
    varietyNames.set(variety.speciesId, names);
  }
  return species
    .filter((s) => filter.familyId === null || s.familyId === filter.familyId)
    .filter((s) => filter.kind === null || s.kind === filter.kind)
    .filter((s) => filter.demand === null || s.demand === filter.demand)
    .filter(
      (s) =>
        query === '' ||
        searchKey(s.name).includes(query) ||
        searchKey(s.latinName).includes(query) ||
        (varietyNames.get(s.id) ?? []).some((name) => name.includes(query)),
    )
    .sort(byName);
}

/** Sorted the French way ("Échalote" after "Courgette", not at the end). */
export function byName<T extends { name: string }>(a: T, b: T): number {
  return a.name.localeCompare(b.name, 'fr');
}

export function byCommonName(a: Family, b: Family): number {
  return a.commonName.localeCompare(b.commonName, 'fr');
}
