import { describe, expect, it } from 'vitest';
import { defaultCatalog } from './catalog.ts';
import { byCode, homeSummary, type HomeInput } from './home.ts';
import type { Bed, Planting, SowingBatch, Variety } from './model.ts';

const { families, species } = defaultCatalog();

const variety = (id: string, speciesKey: string): Variety => ({
  id,
  updatedAt: 0,
  speciesId: `species-${speciesKey}`,
  name: id,
  notes: '',
});

const varieties = [variety('leek', 'leek'), variety('tomato', 'tomato'), variety('carrot', 'carrot'), variety('garlic', 'garlic')];

const bed = (code: string, patch: Partial<Bed> = {}): Bed => ({
  id: code,
  updatedAt: 0,
  gardenId: 'g1',
  code,
  width: 1.2,
  length: 5,
  position: { x: 0, y: 0 },
  rotation: 0,
  archived: false,
  replacesBedIds: [],
  grid: null,
  ...patch,
});

const batch = (id: string, varietyId: string, patch: Partial<SowingBatch> = {}): SowingBatch => ({
  id,
  updatedAt: 0,
  varietyId,
  sownOn: '2027-03-01',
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
const planting = (bedId: string, varietyId: string, startOn: string, endOn: string | null = null, patch: Partial<Planting> = {}): Planting => ({
  id: `p${++count}`,
  updatedAt: 0,
  varietyId,
  bedId,
  origin: 'direct',
  batchId: null,
  startOn,
  endOn,
  share: 'whole',
  plantCount: null,
  placedDespiteAlert: false,
  slots: [],
  ...patch,
});

function input(patch: Partial<HomeInput>): HomeInput {
  return { beds: [bed('A1'), bed('A2')], plantings: [], batches: [], varieties, species, families, on: '2027-05-15', ...patch };
}

describe('home screen', () => {
  it('end criterion of lot 6a: shows the plants to transplant and the crops in place', () => {
    const summary = homeSummary(
      input({
        batches: [
          batch('leeks', 'leek', { sownOn: '2027-04-01', place: 'greenhouse' }),
          batch('tomatoes', 'tomato', { sownOn: '2027-03-10', transplantedOn: '2027-04-20', plantsTransplanted: 24 }),
        ],
        plantings: [
          planting('A1', 'carrot', '2027-04-20'),
          planting('A2', 'garlic', '2026-10-15'),
          planting('A2', 'carrot', '2026-04-01', '2026-08-01'), // ended
          planting('A1', 'garlic', '2027-06-01'), // not yet
        ],
      }),
    );

    expect(summary.toTransplant.map((t) => t.batch.id)).toEqual(['leeks']);
    expect(summary.toTransplant[0]).toMatchObject({ species: { name: 'Poireau' }, progress: { remaining: 30 } });
    expect(summary.readyToPlant.map((t) => t.batch.id)).toEqual(['tomatoes']);
    expect(summary.readyToPlant[0]?.progress.remaining).toBe(24);

    expect(summary.inPlace.map((c) => [c.beds.map((b) => b.code), c.species?.name])).toEqual([
      [['A1'], 'Carotte'],
      [['A2'], 'Ail'],
    ]);
    expect(summary.inPlace[1]?.family?.commonName).toBe('Alliacées');
  });

  it('leaves out batches placed, lost, without transplanting, or sown after the day shown', () => {
    const summary = homeSummary(
      input({
        batches: [
          batch('placed', 'tomato', { transplantedOn: '2027-04-20', plantsTransplanted: 2 }),
          batch('lost', 'leek', { losses: 30 }),
          batch('nursery', 'leek', { toTransplant: false }),
          batch('later', 'leek', { sownOn: '2027-05-16' }),
        ],
        plantings: [planting('A1', 'tomato', '2027-05-10', null, { origin: 'batch', batchId: 'placed', plantCount: 2 })],
      }),
    );
    expect(summary.toTransplant).toEqual([]);
    expect(summary.readyToPlant).toEqual([]);
  });

  it('counts only the plants left in a batch placed in part (R9)', () => {
    const summary = homeSummary(
      input({
        batches: [batch('tomatoes', 'tomato', { transplantedOn: '2027-04-20', plantsTransplanted: 24, losses: 2 })],
        plantings: [planting('A1', 'tomato', '2027-05-10', null, { origin: 'batch', batchId: 'tomatoes', plantCount: 10 })],
      }),
    );
    expect(summary.readyToPlant[0]?.progress.remaining).toBe(12);
  });

  it('puts the oldest work first', () => {
    const summary = homeSummary(
      input({
        batches: [
          batch('b', 'leek', { sownOn: '2027-04-10' }),
          batch('a', 'leek', { sownOn: '2027-03-20' }),
          batch('d', 'tomato', { transplantedOn: '2027-05-01', plantsTransplanted: 5 }),
          batch('c', 'tomato', { transplantedOn: '2027-04-25', plantsTransplanted: 5 }),
        ],
      }),
    );
    expect(summary.toTransplant.map((t) => t.batch.id)).toEqual(['a', 'b']);
    expect(summary.readyToPlant.map((t) => t.batch.id)).toEqual(['c', 'd']);
  });

  it('a crop in place on a bed taken off the plan shows on the beds that replace it (R5)', () => {
    const beds = [bed('A1', { archived: true }), bed('A3', { replacesBedIds: ['A1'] }), bed('A4', { replacesBedIds: ['A1'] })];
    const summary = homeSummary(input({ beds, plantings: [planting('A1', 'garlic', '2026-10-15')] }));
    expect(summary.inPlace[0]?.beds.map((b) => b.code)).toEqual(['A3', 'A4']);
    expect([...summary.byBed.keys()]).toEqual(['A3', 'A4']);
  });

  it('a crop on a bed removed without replacement keeps its own bed, out of the preview', () => {
    const summary = homeSummary(input({ beds: [bed('B1', { archived: true })], plantings: [planting('B1', 'garlic', '2026-10-15')] }));
    expect(summary.inPlace[0]?.beds.map((b) => b.code)).toEqual(['B1']);
    expect(summary.byBed.size).toBe(0);
  });

  it('sorts the crops in place by bed code, then by start date', () => {
    const beds = [bed('A10'), bed('A2'), bed('B1')];
    const summary = homeSummary(
      input({
        beds,
        plantings: [
          planting('B1', 'leek', '2027-03-01'),
          planting('A10', 'carrot', '2027-04-01'),
          planting('A2', 'carrot', '2027-05-01'),
          planting('A2', 'garlic', '2026-10-01'),
        ],
      }),
    );
    expect(summary.inPlace.map((c) => `${c.beds[0]?.code} ${c.variety?.id}`)).toEqual(['A2 garlic', 'A2 carrot', 'A10 carrot', 'B1 leek']);
    expect(summary.byBed.get('A2')?.map((c) => c.variety?.id)).toEqual(['garlic', 'carrot']);
  });

  it('sorts a crop carried by several beds under the first one', () => {
    const beds = [bed('A2'), bed('A1', { archived: true }), bed('A3', { replacesBedIds: ['A1'] }), bed('A4', { replacesBedIds: ['A1'] }), bed('A5')];
    const summary = homeSummary(
      input({
        beds,
        plantings: [planting('A5', 'leek', '2027-03-01'), planting('A1', 'garlic', '2026-10-15'), planting('A2', 'carrot', '2027-04-01')],
      }),
    );
    expect(summary.inPlace.map((c) => c.beds.map((b) => b.code).join('+'))).toEqual(['A2', 'A3+A4', 'A5']);
  });

  it('a bed in use keeps its own crops, even if a newer bed lists it as replaced', () => {
    const beds = [bed('A1'), bed('A3', { replacesBedIds: ['A1'] })];
    const summary = homeSummary(input({ beds, plantings: [planting('A1', 'garlic', '2026-10-15')] }));
    expect(summary.inPlace[0]?.beds.map((b) => b.code)).toEqual(['A1']);
    expect([...summary.byBed.keys()]).toEqual(['A1']);
  });

  it('keeps a crop of unknown variety or bed, last', () => {
    const summary = homeSummary(input({ plantings: [planting('Z9', 'carrot', '2027-04-01'), planting('A1', 'unknown', '2027-04-02')] }));
    expect(summary.inPlace.map((c) => [c.beds.map((b) => b.code), c.species?.name])).toEqual([
      [['A1'], undefined],
      [[], 'Carotte'],
    ]);
  });

  it('a crop ending on the day shown is still in place', () => {
    const summary = homeSummary(input({ plantings: [planting('A1', 'carrot', '2027-04-01', '2027-05-15')] }));
    expect(summary.inPlace).toHaveLength(1);
  });

  it('orders bed codes naturally', () => {
    expect(['B1', 'A10', 'A2', 'a3'].map((code) => ({ code })).sort(byCode).map((b) => b.code)).toEqual(['A2', 'a3', 'A10', 'B1']);
  });
});
