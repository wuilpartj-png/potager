import { describe, expect, it } from 'vitest';
import type { Planting, SowingBatch } from './model.ts';
import { batchProgress, batchSeasons, batchesOfSeason, cropName, endDateError, isIsoDate, overPlacing, plantsOf, startDateError, todayIso, UNSPECIFIED_VARIETY } from './sowing.ts';

const batch = (patch: Partial<SowingBatch> = {}): SowingBatch => ({
  id: 'lot-1',
  updatedAt: 0,
  varietyId: 'v1',
  sownOn: '2027-03-15',
  place: 'indoors',
  container: 'tray',
  seedsSown: 30,
  toTransplant: true,
  transplantedOn: null,
  plantsTransplanted: null,
  losses: 0,
  notes: '',
  ...patch,
});

let count = 0;
const planting = (plantCount: number | null, batchId: string | null = 'lot-1', startOn = '2027-05-10'): Planting => ({
  id: `p${++count}`,
  updatedAt: 0,
  varietyId: 'v1',
  bedId: 'A1',
  origin: batchId ? 'batch' : 'direct',
  batchId,
  startOn,
  endOn: null,
  share: 'whole',
  plantCount,
  placedDespiteAlert: false,
  slots: [],
});

describe('sowing batches (R9)', () => {
  it('a batch to transplant waits for it, then is ready to plant', () => {
    expect(batchProgress(batch(), [])).toMatchObject({ status: 'to-transplant', raised: 30, remaining: 30 });
    const transplanted = batch({ transplantedOn: '2027-04-20', plantsTransplanted: 24 });
    expect(batchProgress(transplanted, [])).toMatchObject({ status: 'ready', raised: 24, remaining: 24 });
  });

  it('a batch without transplanting stays in the nursery until placed', () => {
    expect(batchProgress(batch({ toTransplant: false, seedsSown: 6 }), []).status).toBe('nursery');
  });

  it('follows the plants from end to end: transplanted, lost, placed', () => {
    const b = batch({ transplantedOn: '2027-04-20', plantsTransplanted: 24, losses: 2 });
    const progress = batchProgress(b, [planting(12), planting(4), planting(5, 'other')]);
    expect(progress).toMatchObject({ status: 'ready', raised: 24, placed: 16, remaining: 6 });
    expect(progress.plantings).toHaveLength(2);
  });

  it('is placed once no plant remains, and empty when every plant was lost', () => {
    const b = batch({ toTransplant: false, seedsSown: 40, losses: 4 });
    expect(batchProgress(b, [planting(36)]).status).toBe('placed');
    expect(batchProgress(batch({ losses: 30 }), []).status).toBe('empty');
  });

  it('never counts below zero plants', () => {
    expect(batchProgress(batch({ seedsSown: 10 }), [planting(12)]).remaining).toBe(0);
  });

  it('placing more plants than remain warns without blocking (decision 1 of 2 December)', () => {
    expect(overPlacing(10, 10)).toBeNull();
    expect(overPlacing(10, 12)).toBe('Il ne reste que 10 plants dans ce lot. Tu peux en placer plus quand même.');
    expect(overPlacing(1, 2)).toContain('Il ne reste que 1 plant dans');
    expect(overPlacing(0, 3)).toContain('Il ne reste plus de plants');
  });

  it('lists the batches of a season, and the seasons that have some', () => {
    const batches = [batch({ id: 'a', sownOn: '2026-03-01' }), batch({ id: 'b', sownOn: '2027-04-01' }), batch({ id: 'c', sownOn: '2027-02-10' })];
    expect(batchesOfSeason(batches, 2027).map((b) => b.id)).toEqual(['b', 'c']);
    expect(batchSeasons(batches, 2028)).toEqual([2028, 2027, 2026]);
  });
});

describe('crops placed on beds', () => {
  it('names a crop by its species and variety, or the species alone', () => {
    expect(cropName({ name: 'Tomate' }, { name: 'Cœur de bœuf' })).toBe('Tomate Cœur de bœuf');
    expect(cropName({ name: 'Ail' }, { name: UNSPECIFIED_VARIETY })).toBe('Ail');
  });

  it('counts the plants of a crop in French, with elision', () => {
    expect(plantsOf(12, 'Tomate Cœur de bœuf')).toBe('12 plants de tomate Cœur de bœuf');
    expect(plantsOf(1, 'Ail')).toBe("1 plant d'ail");
    expect(plantsOf(3, 'Haricot nain')).toBe('3 plants de haricot nain');
  });

  it('accepts an end date on or after the start, past dates included (decision 2)', () => {
    expect(endDateError({ startOn: '2026-04-10' }, '2026-04-10')).toBeNull();
    expect(endDateError({ startOn: '2026-04-10' }, '2026-08-01')).toBeNull();
    expect(endDateError({ startOn: '2026-04-10' }, '2026-04-09')).toBe('La fin ne peut pas venir avant la mise en place.');
    expect(endDateError({ startOn: '2026-04-10' }, '')).toBe('Choisis une date de fin.');
  });

  it('knows a real day from an impossible one', () => {
    expect(isIsoDate('2026-02-28')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('15/03/2027')).toBe(false);
  });

  it('writes today in local time', () => {
    expect(todayIso(new Date(2027, 0, 5, 23, 30).getTime())).toBe('2027-01-05');
  });
});

describe('change of the start date of a crop', () => {
  const limits = { today: '2026-12-28', endOn: null, firstHarvestOn: null, sownOn: null };
  it('accepts a past day, today, and a day equal to a limit', () => {
    expect(startDateError('2026-05-10', limits)).toBeNull();
    expect(startDateError('2026-12-28', limits)).toBeNull();
    expect(startDateError('2026-05-10', { ...limits, endOn: '2026-05-10', firstHarvestOn: '2026-05-10', sownOn: '2026-05-10' })).toBeNull();
  });
  it('says what is wrong in each case', () => {
    expect(startDateError('', limits)).toMatch(/Choisis une date/);
    expect(startDateError('2026-12-29', limits)).toMatch(/aujourd'hui/);
    expect(startDateError('2026-10-02', { ...limits, endOn: '2026-10-01' })).toMatch(/fin de la culture/);
    expect(startDateError('2026-07-16', { ...limits, firstHarvestOn: '2026-07-15' })).toMatch(/première récolte/);
    expect(startDateError('2026-03-09', { ...limits, sownOn: '2026-03-10' })).toMatch(/semis du lot/);
  });
});
