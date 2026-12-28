import { describe, expect, it } from 'vitest';
import {
  filterHarvests,
  formatQuantity,
  formatTotals,
  harvestChoices,
  harvestError,
  harvestRows,
  harvestSeasons,
  harvestTotals,
  lastUnit,
  speciesCrops,
} from './harvest.ts';
import type { Bed, Family, Harvest, Planting, Species, Variety } from './model.ts';

// Invented garden (public repository).
const family: Family = { id: 'f', updatedAt: 0, commonName: 'Solanacées', botanicalName: '', returnYears: 4, returnSource: '', colorKey: 'solanaceae' };
const species: Species[] = [
  { id: 'sp-tomato', updatedAt: 0, name: 'Tomate', latinName: '', familyId: 'f', kind: 'fruit', demand: 'high', perennial: false, icon: '', notes: '', plantSpacing: null, rowSpacing: null, spacingSource: '', periods: null },
  { id: 'sp-lettuce', updatedAt: 0, name: 'Laitue', latinName: '', familyId: 'f', kind: 'leaf', demand: 'low', perennial: false, icon: '', notes: '', plantSpacing: null, rowSpacing: null, spacingSource: '', periods: null },
];
const varieties: Variety[] = [
  { id: 'v-tomato', updatedAt: 0, speciesId: 'sp-tomato', name: 'Rose test', notes: '' },
  { id: 'v-lettuce', updatedAt: 0, speciesId: 'sp-lettuce', name: 'Non précisée', notes: '' },
];
function bed(id: string, code: string): Bed {
  return { id, updatedAt: 0, gardenId: null, code, length: 4, width: 1, position: { x: 0, y: 0 }, rotation: 0, archived: false, replacesBedIds: [], grid: null };
}
const beds = [bed('b1', 'A1'), bed('b2', 'A2')];
function planting(id: string, varietyId: string, bedId: string, startOn: string, endOn: string | null): Planting {
  return { id, updatedAt: 0, varietyId, bedId, origin: 'bought', batchId: null, startOn, endOn, share: 'whole', plantCount: null, placedDespiteAlert: false, slots: [] };
}
const plantings = [
  planting('p-tomato', 'v-tomato', 'b1', '2027-05-15', null),
  planting('p-lettuce', 'v-lettuce', 'b2', '2027-04-01', '2027-06-30'),
  planting('p-old', 'v-tomato', 'b2', '2026-05-10', '2026-10-01'),
];
function harvest(id: string, plantingId: string, harvestedOn: string, quantity: number, unit: Harvest['unit'], updatedAt = 1): Harvest {
  return { id, updatedAt, plantingId, harvestedOn, quantity, unit, note: '' };
}

describe('R11: only the crops in place on the chosen day', () => {
  const data = { beds, plantings, varieties, species, families: [family] };

  it('offers the crops in place, by name, with their bed code', () => {
    expect(harvestChoices(data, '2027-06-10').map((c) => c.label)).toEqual(['Laitue · A2', 'Tomate Rose test · A1']);
  });

  it('leaves out crops not yet planted or already ended', () => {
    expect(harvestChoices(data, '2027-05-01').map((c) => c.crop.planting.id)).toEqual(['p-lettuce']);
    expect(harvestChoices(data, '2027-07-01').map((c) => c.crop.planting.id)).toEqual(['p-tomato']);
    expect(harvestChoices(data, '2026-08-01').map((c) => c.crop.planting.id)).toEqual(['p-old']);
  });

  it('keeps the crop on its last day', () => {
    expect(harvestChoices(data, '2027-06-30').map((c) => c.crop.planting.id)).toContain('p-lettuce');
  });

  it('offers nothing for an impossible date', () => {
    expect(harvestChoices(data, '2027-02-30')).toEqual([]);
  });
});

describe('R12: the unit remembers the last one used for each species', () => {
  it('takes the unit of the harvest of the species saved last', () => {
    const harvests = [
      harvest('h1', 'p-tomato', '2027-07-01', 2, 'kg', 10),
      harvest('h2', 'p-old', '2026-08-01', 12, 'pieces', 20),
      harvest('h3', 'p-lettuce', '2027-06-01', 3, 'pieces', 30),
    ];
    // The old tomato crop counts: the memory is by species, not by crop.
    expect(lastUnit('sp-tomato', { harvests, plantings, varieties }, 'kg')).toBe('pieces');
    expect(lastUnit('sp-lettuce', { harvests, plantings, varieties }, 'kg')).toBe('pieces');
  });

  it('falls back on the default unit for a species never harvested', () => {
    expect(lastUnit('sp-lettuce', { harvests: [], plantings, varieties }, 'g')).toBe('g');
    expect(lastUnit(undefined, { harvests: [], plantings, varieties }, 'kg')).toBe('kg');
  });

  it('totals weights in kilos and keeps pieces and bunches apart, without conversion', () => {
    const totals = harvestTotals([
      { quantity: 1.8, unit: 'kg' },
      { quantity: 400, unit: 'g' },
      { quantity: 0.1, unit: 'kg' },
      { quantity: 6, unit: 'pieces' },
      { quantity: 2, unit: 'bunches' },
    ]);
    expect(totals).toEqual({ kg: 2.3, pieces: 6, bunches: 2 });
    expect(formatTotals(totals)).toBe('2,3 kg + 6 pièces + 2 bottes');
    expect(formatTotals(harvestTotals([{ quantity: 3, unit: 'pieces' }]))).toBe('3 pièces');
    expect(formatTotals(harvestTotals([]))).toBe('rien');
  });
});

describe('harvest table', () => {
  const harvests = [
    harvest('h1', 'p-tomato', '2027-07-01', 2.6, 'kg', 1),
    harvest('h2', 'p-lettuce', '2027-06-10', 4, 'pieces', 2),
    harvest('h3', 'p-tomato', '2027-07-01', 1.1, 'kg', 3),
    harvest('h4', 'p-old', '2026-08-01', 3, 'kg', 4),
  ];
  const rows = harvestRows({ harvests, plantings, beds, varieties, species });

  it('lists the latest first; on the same day, the one entered last first', () => {
    expect(rows.map((r) => r.harvest.id)).toEqual(['h3', 'h1', 'h2', 'h4']);
    expect(rows[0]).toMatchObject({ name: 'Tomate Rose test', bedCode: 'A1' });
  });

  it('filters by season, species, bed and month', () => {
    const ids = (filter: Parameters<typeof filterHarvests>[1]) => filterHarvests(rows, filter).map((r) => r.harvest.id);
    expect(ids({ season: 2027 })).toEqual(['h3', 'h1', 'h2']);
    expect(ids({ speciesId: 'sp-tomato' })).toEqual(['h3', 'h1', 'h4']);
    expect(ids({ season: 2027, bedCode: 'A2' })).toEqual(['h2']);
    expect(ids({ season: 2027, month: 7 })).toEqual(['h3', 'h1']);
  });

  it('gives the seasons with harvests, plus the current one', () => {
    expect(harvestSeasons(harvests, 2028)).toEqual([2028, 2027, 2026]);
  });

  it('checks what is typed', () => {
    expect(harvestError({ harvestedOn: '2027-07-01', quantity: 1.5 }, '2027-07-02')).toBeNull();
    expect(harvestError({ harvestedOn: '2027-07-03', quantity: 1.5 }, '2027-07-02')).toMatch(/après aujourd'hui/);
    expect(harvestError({ harvestedOn: '2027-07-01', quantity: 0 }, '2027-07-02')).toMatch(/quantité/);
    expect(harvestError({ harvestedOn: '2027-07-01', quantity: null }, '2027-07-02')).toMatch(/quantité/);
  });

  it('writes quantities the French way', () => {
    expect(formatQuantity(1.8, 'kg')).toBe('1,8 kg');
    expect(formatQuantity(1, 'pieces')).toBe('1 pièce');
    expect(formatQuantity(3, 'bunches')).toBe('3 bottes');
    expect(formatQuantity(250, 'g')).toBe('250 g');
  });
});

describe('"Dans ton jardin" of the plant page', () => {
  it('lists the crops of the species, latest first, with their totals', () => {
    const harvests = [harvest('h1', 'p-tomato', '2027-07-01', 2.6, 'kg'), harvest('h2', 'p-tomato', '2027-07-08', 500, 'g')];
    const crops = speciesCrops('sp-tomato', { harvests, plantings, beds, varieties });
    expect(crops.map((c) => [c.planting.id, c.bedCode, c.totals.kg, c.harvestCount])).toEqual([
      ['p-tomato', 'A1', 3.1, 2],
      ['p-old', 'A2', 0, 0],
    ]);
  });
});
