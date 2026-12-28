import type { Species } from './model.ts';

/**
 * Periods of each species, by month: when to sow (in the warm, under cover, outdoors), to plant out
 * and to harvest. The starting species have advised periods for Belgium, with their sources; the
 * gardener can replace them, or give some to a species of their own (Species.periods, lot S).
 */

export type PeriodKind = 'germinate' | 'cover' | 'sow' | 'plant' | 'harvest';

/** Months of each action, 1 to 12. */
export type SpeciesPeriods = Record<PeriodKind, number[]>;

export const PERIOD_KINDS: PeriodKind[] = ['germinate', 'cover', 'sow', 'plant', 'harvest'];

export const PERIOD_LABELS: Record<PeriodKind, string> = {
  germinate: 'Semis intérieur',
  cover: 'Semis sous abri',
  sow: 'Semis extérieur',
  plant: 'Plantation',
  harvest: 'Récolte',
};

export interface PeriodSource {
  name: string;
  url: string;
}

/** Belgian sources of the advised periods. Only the months are taken from them. */
const SOURCES: Record<string, PeriodSource> = {
  C: { name: 'Cycle en Terre', url: 'https://natpro.be/wp-content/uploads/2024/08/CET-CalendrierDesSemis-2022-Web.pdf' },
  V: { name: 'Vegiwise', url: 'https://www.vegiwise.com/blogs/conseils-potager/calendrier-semis-belgique' },
  N: { name: 'Nature & Progrès Belgique', url: 'https://www.natpro.be/wp-content/uploads/2020/05/NP-Calendrier-2020-online.pdf' },
  O: { name: 'COMPO Belgique', url: 'https://www.compo.be/fr/conseil/entretien-des-plantes/herbes-fruits-legumes/almanach-potager' },
  P: { name: 'COMPO Belgique', url: 'https://www.compo.be/nl/advies/planten/kruiden-groenten-fruit/zoete-aardappel' },
  L: { name: 'Landbouwleven', url: 'https://www.landbouwleven.be/16734/article/2023-05-16/zoete-aardappel-van-het-veld-naar-de-moestuin' },
  F: { name: 'RTBF', url: 'https://www.rtbf.be/article/la-culture-des-fraisiers-de-la-plantation-a-la-recolte-11213701' },
  K: { name: 'RTBF', url: 'https://www.rtbf.be/article/le-cresson-si-bon-pour-la-sante-si-facile-a-cultiver-si-simple-a-cuisiner-10509633' },
  A: { name: "L'Avenir", url: 'https://www.lavenir.net/lifestyle/2015/03/20/que-faire-en-mars-au-potager-4DNHNHWY4BCH7JFXF7O7MZ7OJU/' },
};

/** A run of months, 1 to 12, both included. */
export interface MonthRange {
  from: number;
  to: number;
}

/**
 * [germinate, cover, sow, plant, harvest, sources]: "3-4" = March to April, "10-2" runs over the new
 * year, "3-4,8-9" = two runs, "" = not done for this species.
 *
 * Sources: one group per action, in the same order. Letters = SOURCES, "-" = nothing to source,
 * "?" = usual value of garden guides, no Belgian source found.
 *
 * - A half month in a source counts as a whole month.
 * - The sources give one period for all sowings under protection. It goes to "germinate" for the
 *   species that need warmth, to "cover" (greenhouse, cold frame) for the hardy ones.
 */
const PERIODS: Record<string, [string, string, string, string, string, string]> = {
  tomato: ['2-3', '', '', '5-6', '6-10', 'C - - C C'],
  potato: ['', '', '', '3-4', '6-11', '- - - V N'],
  pepper: ['2-4', '', '', '5', '7-10', 'C - - C C'],
  eggplant: ['2-3', '', '', '5', '7-9', 'C - - C C'],
  cabbage: ['', '2', '3-6', '7-10', '8-10', '- C C C C'],
  cauliflower: ['', '3-5', '', '5-7', '8-10', '- C - ? C'],
  broccoli: ['', '4-5', '6', '5-7', '8-9', '- C C ? C'],
  'brussels-sprouts': ['', '', '4-5', '5-6', '10-2', '- - C ? C'],
  radish: ['', '2', '3-8', '', '5-10', '- C C - C'],
  turnip: ['', '', '3-9', '', '5-11', '- - C - C'],
  rocket: ['', '', '3-9', '', '4-11', '- - C - C'],
  kale: ['', '5-7', '4-6', '6-8', '9-3', '- C V C C'],
  'red-cabbage': ['', '2', '3-6', '7-10', '8-12', '- C C C N'],
  'savoy-cabbage': ['', '3', '4-5', '6-7', '8-11', '- C C ? C'],
  kohlrabi: ['', '', '3-7', '4-8', '6-9', '- - C ? C'],
  'chinese-cabbage': ['', '', '6-8', '8', '9-11', '- - C ? C'],
  'black-radish': ['', '2,9', '3-8', '', '9-11', '- C C - C'],
  cress: ['', '', '3-9', '', '4-10', '- - K - K'],
  mizuna: ['', '9', '3-8', '', '1-12', '- C C - C'],
  mustard: ['', '9', '3-8', '', '1-12', '- C C - C'],
  'bush-bean': ['', '', '5-7', '', '7-9', '- - C - C'],
  'pole-bean': ['', '', '5-7', '', '7-9', '- - C - C'],
  pea: ['', '', '3-5', '', '6-7', '- - C - C'],
  'broad-bean': ['', '', '2-4', '', '5-7', '- - C - C'],
  garlic: ['', '', '', '10-12', '7-8', '- - - V N'],
  onion: ['', '2', '3-5', '4-5', '8-9', '- C C C C'],
  shallot: ['', '', '', '2-3,10-12', '7-8', '- - - V N'],
  leek: ['', '2-4', '5-6', '3-7', '9-2', '- C V C C'],
  'welsh-onion': ['', '', '3-6', '5-7', '6-11', '- - ? ? ?'],
  carrot: ['', '2-3', '3-7', '', '6-12', '- C C - C'],
  parsnip: ['', '', '3-6', '', '7-1', '- - C - C'],
  celery: ['3-4', '', '', '5-6', '9-10', 'C - - ? C'],
  celeriac: ['2-3', '', '', '5', '8-11', 'V - - V N'],
  fennel: ['2-4', '', '5-7', '5-7', '5-10', 'C - C ? C'],
  parsley: ['', '3', '4-7', '4-5', '1-12', '- C C ? C'],
  chervil: ['', '', '3-8', '', '5-10', '- - C - C'],
  zucchini: ['4', '', '5', '5-6', '6-10', 'C - C C N'],
  squash: ['4', '', '5', '5-6', '8-10', 'C - C C N'],
  pumpkin: ['4', '', '5', '5-6', '8-10', 'C - C C N'],
  'red-kuri': ['4', '', '5', '5-6', '8-10', 'C - C C N'],
  cucumber: ['3-4', '', '5', '5', '7-9', 'C - C C C'],
  beetroot: ['', '', '4-6', '5-7', '6-10', '- - C C C'],
  chard: ['', '', '4-7', '', '6-10', '- - C - C'],
  spinach: ['', '1', '2-4,7-9', '', '3-5,9-11', '- C C - C'],
  lettuce: ['', '2', '3-9', '3-9', '4-2', '- C C ? C'],
  chicory: ['', '9', '6-8', '6-8', '9-11', '- C C ? C'],
  witloof: ['', '', '5', '', '12-1', '- - C - C'],
  'jerusalem-artichoke': ['', '', '', '3-4', '10-3', '- - - ? N'],
  'lambs-lettuce': ['', '', '7-10', '', '9-2', '- - C - C'],
  'sweet-corn': ['4', '', '5-6', '5-6', '7-10', 'C - C ? C'],
  strawberry: ['', '', '', '3,8-10', '5-7,9-10', '- - - AF N'],
  asparagus: ['', '', '', '3-4', '4-6', '- - - ? O'],
  'sweet-potato': ['3-4', '', '', '5', '9-10', '? - - LP LP'],
  purslane: ['', '', '3-7', '', '5-9', '- - C - C'],
};

function parse(text: string): number[] {
  const months = new Set<number>();
  for (const part of text.split(',').filter(Boolean)) {
    const [from = 1, to = from] = part.split('-').map(Number);
    for (let m = from; ; m = (m % 12) + 1) {
      months.add(m);
      if (m === to) break;
    }
  }
  return [...months].sort((a, b) => a - b);
}

function record<T>(value: (kind: PeriodKind, index: number) => T): Record<PeriodKind, T> {
  return Object.fromEntries(PERIOD_KINDS.map((kind, i) => [kind, value(kind, i)])) as Record<PeriodKind, T>;
}

function starting(speciesId: string) {
  return PERIODS[speciesId.replace(/^species-/, '')];
}

/** Advised periods of a starting species ("species-tomato"), null for one added by the gardener. */
export function advisedPeriods(speciesId: string): SpeciesPeriods | null {
  const found = starting(speciesId);
  return found ? record((_, i) => parse(found[i] ?? '')) : null;
}

/** Sources of the advised periods, and the actions for which no Belgian source was found. */
export function periodSources(speciesId: string): { sources: PeriodSource[]; usual: PeriodKind[] } {
  const groups = starting(speciesId)?.[5].split(' ') ?? [];
  const letters = [...new Set(groups.join(''))];
  return {
    sources: letters.flatMap((letter) => SOURCES[letter] ?? []),
    usual: PERIOD_KINDS.filter((_, i) => groups[i] === '?'),
  };
}

type WithPeriods = Pick<Species, 'id' | 'periods'>;

/** Months that apply to a species: those of the gardener, else the advised ones, else null. */
export function speciesPeriods(species: WithPeriods): SpeciesPeriods | null {
  const own = species.periods;
  return own ? record((kind) => own[kind] ?? []) : advisedPeriods(species.id);
}

/** What to store for the months chosen: null when they are the advised ones, or when there is none. */
export function periodsToStore(speciesId: string, chosen: SpeciesPeriods): SpeciesPeriods | null {
  const sorted = record((kind) => [...new Set(chosen[kind])].sort((a, b) => a - b));
  const advised = advisedPeriods(speciesId);
  if (advised) return JSON.stringify(advised) === JSON.stringify(sorted) ? null : sorted;
  return PERIOD_KINDS.some((kind) => sorted[kind].length > 0) ? sorted : null;
}

/** The periods as runs of months, to draw them. One over the new year is split in two. */
export function growingPeriods(species: WithPeriods): Record<PeriodKind, MonthRange[]> | null {
  const months = speciesPeriods(species);
  return months && record((kind) => toRanges(months[kind]));
}

function toRanges(months: number[]): MonthRange[] {
  const ranges: MonthRange[] = [];
  for (const m of months) {
    const last = ranges.at(-1);
    if (last && last.to === m - 1) last.to = m;
    else ranges.push({ from: m, to: m });
  }
  return ranges;
}

/** "Ce mois-ci": the actions of "que semer, que planter". The harvest is not one of them. */
export type MonthAction = Exclude<PeriodKind, 'harvest'>;

/** What to sow and to plant in a month (1 to 12), by action; an action with nothing to do is left out. */
export function monthActions<T extends WithPeriods>(species: T[], month: number): Array<{ kind: MonthAction; species: T[] }> {
  const all = species.map((s) => ({ species: s, periods: speciesPeriods(s) }));
  return (['germinate', 'cover', 'sow', 'plant'] as const)
    .map((kind) => ({ kind, species: all.filter(({ periods }) => periods?.[kind].includes(month)).map((s) => s.species) }))
    .filter((action) => action.species.length > 0);
}

/**
 * Lines needed to draw the periods without overlap: each action goes on the first line where all its
 * runs are free, so that a tomato (sown, planted, then harvested) reads from left to right on one line.
 */
export function periodLanes(periods: Record<PeriodKind, MonthRange[]>, kinds: PeriodKind[] = PERIOD_KINDS): PeriodKind[][] {
  const lanes: PeriodKind[][] = [];
  const overlap = (a: MonthRange, b: MonthRange) => a.from <= b.to && b.from <= a.to;
  for (const kind of kinds) {
    if (periods[kind].length === 0) continue;
    const free = lanes.find((lane) => lane.every((other) => !periods[other].some((a) => periods[kind].some((b) => overlap(a, b)))));
    if (free) free.push(kind);
    else lanes.push([kind]);
  }
  return lanes;
}

/** "mars à avril", "juin", "octobre à février". */
export function rangeLabel(r: MonthRange, months: string[]): string {
  return r.from === r.to ? (months[r.from - 1] ?? '') : `${months[r.from - 1] ?? ''} à ${months[r.to - 1] ?? ''}`;
}

/** Every run in words, one over the new year joined again: "mars à avril et août", "octobre à février". */
export function periodText(ranges: MonthRange[], months: string[]): string {
  if (ranges.some((r) => r.from === 1 && r.to === 12)) return "toute l'année";
  const winter = ranges.find((r) => r.from === 1);
  const autumn = ranges.find((r) => r.to === 12);
  const joined =
    winter && autumn && winter !== autumn
      ? [...ranges.filter((r) => r !== winter && r !== autumn), { from: autumn.from, to: winter.to }]
      : ranges;
  return joined.map((r) => rangeLabel(r, months)).join(' et ');
}
