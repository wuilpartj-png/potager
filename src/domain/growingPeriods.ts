/**
 * Advised periods of the starting species, by month: when to start the seeds in the warm,
 * to sow outdoors, to plant out and to harvest. Usual values of sowing calendars for a
 * temperate climate (Belgium); they shift with the year and the variety.
 */

export type PeriodKind = 'germinate' | 'sow' | 'plant' | 'harvest';

export const PERIOD_KINDS: PeriodKind[] = ['germinate', 'sow', 'plant', 'harvest'];

export const PERIOD_LABELS: Record<PeriodKind, string> = {
  germinate: 'Semis intérieur',
  sow: 'Semis extérieur',
  plant: 'Plantation',
  harvest: 'Récolte',
};

export const PERIODS_SOURCE =
  'Périodes usuelles des calendriers de semis pour un climat tempéré (Belgique). À décaler selon l’année, la météo et la variété.';

/** A run of months, 1 to 12, both included. */
export interface MonthRange {
  from: number;
  to: number;
}

/**
 * [germinate, sow, plant, harvest]: "3-4" = March to April, "10-2" runs over the new year,
 * "3-4,8-9" = two runs, "" = not done for this species. Germinate: started under cover, in the
 * warm (for potatoes and sweet potatoes, the tubers). Sow: outdoors, in place or in a nursery bed.
 */
const PERIODS: Record<string, [string, string, string, string]> = {
  tomato: ['3-4', '', '5-6', '7-10'],
  potato: ['3', '', '4-5', '6-9'],
  pepper: ['2-3', '', '5-6', '8-10'],
  eggplant: ['2-3', '', '5-6', '8-9'],
  cabbage: ['2-3', '4-6', '5-7', '7-11'],
  cauliflower: ['2-3', '4-6', '5-7', '7-11'],
  broccoli: ['3-4', '4-6', '5-7', '7-10'],
  'brussels-sprouts': ['', '3-5', '5-6', '10-2'],
  radish: ['', '3-9', '', '4-10'],
  turnip: ['', '3-4,7-9', '', '5-6,9-12'],
  rocket: ['', '3-9', '', '4-10'],
  kale: ['', '4-6', '6-7', '10-3'],
  'red-cabbage': ['2-3', '4-5', '5-6', '8-11'],
  'savoy-cabbage': ['', '4-6', '6-7', '9-2'],
  kohlrabi: ['2-3', '4-7', '4-8', '6-10'],
  'chinese-cabbage': ['', '7-8', '8', '9-11'],
  'black-radish': ['', '6-8', '', '9-12'],
  cress: ['', '3-9', '', '4-10'],
  mizuna: ['', '3-5,8-9', '', '4-6,9-11'],
  mustard: ['', '3-5,8-9', '', '4-6,9-11'],
  'bush-bean': ['', '5-7', '', '7-9'],
  'pole-bean': ['4', '5-6', '5-6', '7-10'],
  pea: ['', '2-5', '', '5-7'],
  'broad-bean': ['1-2', '2-4', '3-4', '6-7'],
  garlic: ['', '', '10-12,2-3', '6-7'],
  onion: ['2-3', '3-4', '3-4', '7-9'],
  shallot: ['', '', '2-3,10-11', '6-7'],
  leek: ['2-3', '3-5', '5-7', '9-3'],
  'welsh-onion': ['', '3-6', '5-7', '6-11'],
  carrot: ['', '3-7', '', '6-11'],
  parsnip: ['', '3-5', '', '10-2'],
  celery: ['2-4', '', '5-6', '8-10'],
  celeriac: ['2-3', '', '5-6', '9-11'],
  fennel: ['3-4', '5-7', '5-7', '7-10'],
  parsley: ['2-3', '3-8', '4-5', '5-12'],
  chervil: ['', '3-9', '', '4-11'],
  zucchini: ['4-5', '5-6', '5-6', '7-10'],
  squash: ['4-5', '5-6', '5-6', '9-10'],
  pumpkin: ['4-5', '5-6', '5-6', '9-10'],
  'red-kuri': ['4-5', '5-6', '5-6', '9-10'],
  cucumber: ['4-5', '', '5-6', '7-9'],
  beetroot: ['3', '4-7', '4-5', '6-11'],
  chard: ['', '4-7', '', '6-11'],
  spinach: ['', '3-5,8-9', '', '4-6,10-12'],
  lettuce: ['2-4', '3-8', '3-9', '5-10'],
  chicory: ['', '5-7', '6-8', '8-11'],
  witloof: ['', '5-6', '', '11-3'],
  'jerusalem-artichoke': ['', '', '3-4', '10-3'],
  'lambs-lettuce': ['', '7-9', '', '10-3'],
  'sweet-corn': ['4-5', '5-6', '5-6', '8-9'],
  strawberry: ['', '', '3-4,8-9', '5-7'],
  asparagus: ['', '', '3-4', '4-6'],
  'sweet-potato': ['3-4', '', '5-6', '9-10'],
  purslane: ['', '5-7', '', '6-9'],
};

function parse(text: string): MonthRange[] {
  if (!text) return [];
  return text.split(',').map((part) => {
    const [a, b] = part.split('-');
    const from = Number(a);
    return { from, to: b === undefined ? from : Number(b) };
  });
}

/**
 * Advised periods of a starting species ("species-tomato"), null for one added by the gardener.
 * A run over the new year ("10-2") is split in two: October to December, then January to February.
 */
export function growingPeriods(speciesId: string): Record<PeriodKind, MonthRange[]> | null {
  const found = PERIODS[speciesId.replace(/^species-/, '')];
  if (!found) return null;
  const result = {} as Record<PeriodKind, MonthRange[]>;
  PERIOD_KINDS.forEach((kind, i) => {
    result[kind] = parse(found[i] ?? '').flatMap((r) =>
      r.from <= r.to ? [r] : [{ from: r.from, to: 12 }, { from: 1, to: r.to }],
    );
  });
  return result;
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
  const winter = ranges.find((r) => r.from === 1);
  const autumn = ranges.find((r) => r.to === 12);
  const joined =
    winter && autumn && winter !== autumn
      ? [...ranges.filter((r) => r !== winter && r !== autumn), { from: autumn.from, to: winter.to }]
      : ranges;
  return joined.map((r) => rangeLabel(r, months)).join(' et ');
}
