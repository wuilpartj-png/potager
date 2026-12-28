import type { Phase } from './timeline.ts';
import type { IsoDate } from './model.ts';

/**
 * Places dates on a year drawn as twelve columns of the same width (Calendrier): a day goes in the
 * column of its month, not at its rank in the year. Positions are shares of the width, 0 to 1.
 */

/** Start of a day, "YYYY-MM-DD". */
export function yearPosition(iso: IsoDate): number {
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return (month - 1 + (day - 1) / daysInMonth) / 12;
}

/** End of a day. */
function yearPositionAfter(iso: IsoDate): number {
  const [year, month] = iso.split('-').map(Number) as [number, number];
  return yearPosition(iso) + 1 / new Date(Date.UTC(year, month, 0)).getUTCDate() / 12;
}

export interface PlacedPhase extends Phase {
  start: number;
  width: number;
  lane: number;
  /** Where its word is written: in the bar, or beside it when the bar is too short. */
  label: 'inside' | 'right' | 'left';
}

/** Room a word needs, for the narrowest table (880 px of months). */
const WORD = 0.085;

/**
 * Bars of a crop. The long ones share a line. The word of a short one is written beside it, on the
 * side with room, never out of the table; when it would cover another bar, it goes to its own line.
 */
export function placePhases(phases: Phase[]): PlacedPhase[] {
  const lanes: [number, number][][] = [[]];
  const free = (lane: number, from: number, to: number) => (lanes[lane] ?? []).every(([a, b]) => to <= a + 1e-9 || from >= b - 1e-9);
  const bars = phases.map((phase) => {
    const start = yearPosition(phase.from);
    return { ...phase, start, width: yearPositionAfter(phase.to) - start };
  });
  const placed = new Map<Phase, PlacedPhase>();
  for (const bar of bars.filter((b) => b.width >= WORD)) {
    lanes[0]?.push([bar.start, bar.start + bar.width]);
    placed.set(bar, { ...bar, lane: 0, label: 'inside' });
  }
  for (const bar of bars.filter((b) => b.width < WORD)) {
    const end = bar.start + bar.width;
    // At least one side has room in the table: a free line is then always found.
    const sides: { label: 'right' | 'left'; from: number; to: number }[] = [];
    if (end + WORD <= 1) sides.push({ label: 'right', from: bar.start, to: end + WORD });
    if (bar.start - WORD >= 0 || sides.length === 0) sides.push({ label: 'left', from: bar.start - WORD, to: end });
    let lane = 0;
    let side = sides.find((x) => free(lane, x.from, x.to));
    while (!side) {
      lane++;
      side = sides.find((x) => free(lane, x.from, x.to));
    }
    (lanes[lane] ??= []).push([side.from, side.to]);
    placed.set(bar, { ...bar, lane, label: side.label });
  }
  return bars.map((bar) => placed.get(bar) as PlacedPhase);
}
