import { describe, expect, it } from 'vitest';
import { defaultCatalog } from './catalog.ts';
import { PERIOD_KINDS, growingPeriods, periodLanes, periodText } from './growingPeriods.ts';

describe('growingPeriods', () => {
  it('gives the four periods of the tomato', () => {
    expect(growingPeriods('species-tomato')).toEqual({
      germinate: [{ from: 3, to: 4 }],
      sow: [],
      plant: [{ from: 5, to: 6 }],
      harvest: [{ from: 7, to: 10 }],
    });
  });

  it('splits a run over the new year and keeps two runs apart', () => {
    expect(growingPeriods('species-leek')?.harvest).toEqual([
      { from: 9, to: 12 },
      { from: 1, to: 3 },
    ]);
    expect(growingPeriods('species-turnip')?.sow).toEqual([
      { from: 3, to: 4 },
      { from: 7, to: 9 },
    ]);
  });

  it('knows every starting species, and none added by the gardener', () => {
    for (const s of defaultCatalog().species) {
      const p = growingPeriods(s.id);
      expect(p, s.id).not.toBeNull();
      expect(p?.harvest.length, s.id).toBeGreaterThan(0);
      for (const r of Object.values(p ?? {}).flat()) {
        expect(r.from >= 1 && r.to <= 12 && r.from <= r.to, s.id).toBe(true);
      }
    }
    expect(growingPeriods('species-user-1')).toBeNull();
  });
});

describe('periodLanes', () => {
  const lanes = (id: string) => periodLanes(growingPeriods(id) as NonNullable<ReturnType<typeof growingPeriods>>);

  it('puts the tomato on one line and splits the actions that overlap', () => {
    expect(lanes('species-tomato')).toEqual([['germinate', 'plant', 'harvest']]);
    expect(lanes('species-cabbage')).toEqual([['germinate', 'sow', 'harvest'], ['plant']]);
  });

  it('never draws two periods on the same month of a line, and forgets none', () => {
    for (const s of defaultCatalog().species) {
      const p = growingPeriods(s.id);
      if (!p) continue;
      const found = periodLanes(p);
      expect(found.flat().sort(), s.id).toEqual(PERIOD_KINDS.filter((k) => p[k].length > 0).sort());
      for (const lane of found) {
        const months = lane.flatMap((k) => p[k].flatMap((r) => Array.from({ length: r.to - r.from + 1 }, (_, i) => r.from + i)));
        expect(new Set(months).size, s.id).toBe(months.length);
      }
    }
  });
});

describe('periodText', () => {
  const months = ['jan', 'fév', 'mar', 'avr', 'mai', 'juin', 'juil', 'août', 'sep', 'oct', 'nov', 'déc'];

  it('joins a run over the new year and lists separate runs', () => {
    expect(periodText(growingPeriods('species-leek')?.harvest ?? [], months)).toBe('sep à mar');
    expect(periodText(growingPeriods('species-turnip')?.sow ?? [], months)).toBe('mar à avr et juil à sep');
    expect(periodText([], months)).toBe('');
  });
});
