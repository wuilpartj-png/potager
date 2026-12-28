import { describe, expect, it } from 'vitest';
import type { Phase, PhaseKind } from './timeline.ts';
import { placePhases, yearPosition } from './yearLayout.ts';

const phase = (kind: PhaseKind, from: string, to: string): Phase => ({ kind, from, to });

describe('dates on twelve equal columns', () => {
  it('puts the first of a month at the start of its column, in any year', () => {
    for (const year of ['2026', '2028']) {
      expect(yearPosition(`${year}-01-01`)).toBe(0);
      expect(yearPosition(`${year}-03-01`)).toBeCloseTo(2 / 12);
      expect(yearPosition(`${year}-12-01`)).toBeCloseTo(11 / 12);
    }
  });
  it('places a day by its rank in its own month', () => {
    expect(yearPosition('2026-02-15')).toBeCloseTo((1 + 14 / 28) / 12);
    expect(yearPosition('2028-02-15')).toBeCloseTo((1 + 14 / 29) / 12);
  });
});

describe('bars of a crop', () => {
  it('ends with the last day included, and puts long bars on one line', () => {
    const bars = placePhases([phase('nursery', '2026-03-01', '2026-05-31'), phase('growing', '2026-06-01', '2026-12-31')]);
    expect(bars.map((b) => [b.lane, b.label])).toEqual([[0, 'inside'], [0, 'inside']]);
    expect(bars[0]!.start + bars[0]!.width).toBeCloseTo(5 / 12);
    expect(bars[1]!.start + bars[1]!.width).toBeCloseTo(1);
  });
  it('writes the word of a short bar beside it, without leaving the table', () => {
    expect(placePhases([phase('growing', '2026-01-02', '2026-01-04')])[0]).toMatchObject({ lane: 0, label: 'right' });
    expect(placePhases([phase('growing', '2026-12-28', '2026-12-28')])[0]).toMatchObject({ lane: 0, label: 'left' });
  });
  it('places every short bar of a leap year inside the table', () => {
    for (let day = 0; day < 366; day++) {
      const on = new Date(Date.UTC(2028, 0, 1 + day)).toISOString().slice(0, 10);
      const [bar] = placePhases([phase('growing', on, on)]);
      expect(bar!.lane).toBe(0);
      if (bar!.label === 'right') expect(bar!.start).toBeLessThan(0.92);
      else expect(bar!.start).toBeGreaterThan(0.9);
    }
  });
  it('uses the free side next to a long bar', () => {
    const bars = placePhases([phase('growing', '2026-03-01', '2026-06-10'), phase('harvest', '2026-06-11', '2026-06-14')]);
    expect(bars[1]).toMatchObject({ lane: 0, label: 'right' });
  });
  it('gives its own line to a short bar without room on either side', () => {
    const bars = placePhases([phase('nursery', '2026-02-01', '2026-05-31'), phase('growing', '2026-06-01', '2026-06-04'), phase('harvest', '2026-06-05', '2026-09-30')]);
    expect(bars.map((b) => b.lane)).toEqual([0, 1, 0]);
    const ends = placePhases([phase('growing', '2026-10-01', '2026-12-29'), phase('harvest', '2026-12-30', '2026-12-31')]);
    expect(ends[1]).toMatchObject({ lane: 1, label: 'left' });
  });
});
