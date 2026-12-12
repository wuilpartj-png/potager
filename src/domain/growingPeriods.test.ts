import { describe, expect, it } from 'vitest';
import { defaultCatalog } from './catalog.ts';
import { growingPeriods } from './growingPeriods.ts';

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
