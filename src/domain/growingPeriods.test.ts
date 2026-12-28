import { describe, expect, it } from 'vitest';
import { defaultCatalog } from './catalog.ts';
import {
  PERIOD_KINDS,
  advisedPeriods,
  growingPeriods,
  monthActions,
  periodLanes,
  periodSources,
  periodText,
  periodsToStore,
  type SpeciesPeriods,
} from './growingPeriods.ts';
import type { Species } from './model.ts';

const catalog = defaultCatalog().species;
const get = (id: string, changes: Partial<Species> = {}): Species => ({ ...(catalog.find((s) => s.id === id) as Species), ...changes });
const own: SpeciesPeriods = { germinate: [], cover: [], sow: [], plant: [2], harvest: [1, 11, 12] };

describe('growingPeriods', () => {
  it('gives the advised periods of the tomato', () => {
    expect(growingPeriods(get('species-tomato'))).toEqual({
      germinate: [{ from: 2, to: 3 }],
      cover: [],
      sow: [],
      plant: [{ from: 5, to: 6 }],
      harvest: [{ from: 6, to: 10 }],
    });
  });

  it('splits a run over the new year and keeps two runs apart', () => {
    expect(growingPeriods(get('species-leek'))?.harvest).toEqual([
      { from: 1, to: 2 },
      { from: 9, to: 12 },
    ]);
    expect(growingPeriods(get('species-spinach'))?.sow).toEqual([
      { from: 2, to: 4 },
      { from: 7, to: 9 },
    ]);
  });

  it('knows every starting species, and none added by the gardener', () => {
    expect(catalog).toHaveLength(54);
    for (const s of catalog) {
      const p = growingPeriods(s);
      expect(p, s.id).not.toBeNull();
      expect(p?.harvest.length, s.id).toBeGreaterThan(0);
      expect(PERIOD_KINDS.some((k) => k !== 'harvest' && p![k].length > 0), s.id).toBe(true);
      for (const r of Object.values(p ?? {}).flat()) {
        expect(r.from >= 1 && r.to <= 12 && r.from <= r.to, s.id).toBe(true);
      }
    }
    expect(growingPeriods(get('species-leek', { id: 'species-user-1' }))).toBeNull();
  });

  it('puts the periods of the gardener before the advised ones', () => {
    expect(growingPeriods(get('species-tomato', { periods: own }))).toEqual({
      germinate: [],
      cover: [],
      sow: [],
      plant: [{ from: 2, to: 2 }],
      harvest: [
        { from: 1, to: 1 },
        { from: 11, to: 12 },
      ],
    });
    expect(growingPeriods(get('species-leek', { id: 'own-1', periods: own }))?.plant).toEqual([{ from: 2, to: 2 }]);
  });
});

describe('periodSources', () => {
  it('has a source, or says there is none, for every advised period', () => {
    for (const s of catalog) {
      const { sources, usual } = periodSources(s.id);
      expect(sources.length + usual.length, s.id).toBeGreaterThan(0);
      for (const source of sources) expect(source.url).toMatch(/^https:/);
      for (const kind of usual) expect(advisedPeriods(s.id)?.[kind].length, `${s.id} ${kind}`).toBeGreaterThan(0);
    }
    expect(catalog.filter((s) => periodSources(s.id).sources.length === 0).map((s) => s.name)).toEqual(['Ciboule']);
  });

  it('names the sources of a species once, and nothing for one added by the gardener', () => {
    expect(periodSources('species-leek').sources.map((s) => s.name)).toEqual(['Cycle en Terre', 'Vegiwise']);
    expect(periodSources('species-asparagus').usual).toEqual(['plant']);
    expect(periodSources('own-1')).toEqual({ sources: [], usual: [] });
  });
});

describe('periodsToStore', () => {
  it('stores nothing when the months are the advised ones, or when there is none', () => {
    expect(periodsToStore('species-leek', advisedPeriods('species-leek')!)).toBeNull();
    expect(periodsToStore('own-1', { germinate: [], cover: [], sow: [], plant: [], harvest: [] })).toBeNull();
  });

  it('stores the months in order, also when a starting species is emptied', () => {
    expect(periodsToStore('own-1', { ...own, harvest: [12, 1, 11] })).toEqual(own);
    const none = { germinate: [], cover: [], sow: [], plant: [], harvest: [] };
    expect(periodsToStore('species-leek', none)).toEqual(none);
  });
});

describe('monthActions ("Ce mois-ci")', () => {
  const names = (month: number, species = catalog) =>
    Object.fromEntries(monthActions(species, month).map((a) => [a.kind, a.species.map((s) => s.name)]));

  it('in February, proposes leeks and onions, and no tomato in the garden', () => {
    const february = names(2);
    expect(february.cover).toEqual(expect.arrayContaining(['Poireau', 'Oignon']));
    expect(february.sow).not.toContain('Tomate');
    expect(february.plant).not.toContain('Tomate');
    expect(names(5).plant).toContain('Tomate');
  });

  it('follows the periods of the gardener and leaves out empty actions', () => {
    const species = [get('species-tomato', { periods: own }), get('species-leek', { periods: { ...own, plant: [3] } })];
    expect(names(2, species)).toEqual({ plant: ['Tomate'] });
    expect(names(11, species)).toEqual({});
  });
});

describe('periodLanes', () => {
  const lanes = (id: string) => periodLanes(growingPeriods(get(id))!);

  it('puts the potato on one line and splits the actions that overlap', () => {
    expect(lanes('species-potato')).toEqual([['plant', 'harvest']]);
    expect(lanes('species-tomato')).toEqual([['germinate', 'plant'], ['harvest']]);
  });

  it('never draws two periods on the same month of a line, and forgets none', () => {
    for (const s of catalog) {
      const p = growingPeriods(s);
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
    expect(periodText(growingPeriods(get('species-leek'))!.harvest, months)).toBe('sep à fév');
    expect(periodText(growingPeriods(get('species-spinach'))!.sow, months)).toBe('fév à avr et juil à sep');
    expect(periodText(growingPeriods(get('species-parsley'))!.harvest, months)).toBe("toute l'année");
    expect(periodText([], months)).toBe('');
  });
});
