import { describe, expect, it } from 'vitest';
import { defaultCatalog } from './catalog.ts';
import {
  fitGrid,
  fromBed,
  gridOf,
  movedSlots,
  slotLines,
  toBed,
  freeSlots,
  gridOverflows,
  insideBed,
  proposeGrid,
  shareOfSlots,
  slotAt,
  slotPositions,
  slotsInUse,
  spreadGrid,
} from './bedSlots.ts';
import type { Bed, Planting } from './model.ts';

const bed: Bed = {
  id: 'b',
  updatedAt: 0,
  gardenId: null,
  code: 'A1',
  width: 1.2,
  length: 5,
  position: { x: 10, y: 20 },
  rotation: 0,
  archived: false,
  replacesBedIds: [],
  grid: { rows: 3, perRow: 5, rowSpacing: 40, plantSpacing: 100 },
};

const planting = (id: string, slots: number[], endOn: string | null = null): Planting => ({
  id,
  updatedAt: 0,
  varietyId: 'v',
  bedId: 'b',
  origin: 'bought',
  batchId: null,
  startOn: '2027-04-01',
  endOn,
  share: 'whole',
  plantCount: slots.length,
  placedDespiteAlert: false,
  slots,
});

describe('places of the plants on a bed', () => {
  it('end criterion of lot P2: the lettuce proposes rows and plants per row from its spacing and the bed', () => {
    const lettuce = defaultCatalog().species.find((s) => s.id === 'species-lettuce')!;
    expect(proposeGrid(bed, lettuce)).toEqual({ rows: 4, perRow: 16, rowSpacing: 30, plantSpacing: 30 });
    const leek = defaultCatalog().species.find((s) => s.id === 'species-leek')!;
    expect(proposeGrid(bed, leek)).toEqual({ rows: 4, perRow: 41, rowSpacing: 30, plantSpacing: 12 });
  });

  it('every starting species has a spacing', () => {
    expect(defaultCatalog().species.filter((s) => s.plantSpacing === null || s.rowSpacing === null)).toEqual([]);
  });

  it('keeps at least one row and one plant, and spreads a grid evenly', () => {
    expect(fitGrid({ width: 0.5, length: 0.5 }, 120, 150)).toMatchObject({ rows: 1, perRow: 1 });
    expect(spreadGrid(bed, 3, 5)).toEqual({ rows: 3, perRow: 5, rowSpacing: 40, plantSpacing: 100 });
    // 400 cm in 13 plants: 30 cm, never 31 (the places would stick out of the bed).
    const p1 = { width: 1.2, length: 4 };
    expect(spreadGrid(p1, 3, 13).plantSpacing).toBe(30);
    expect(gridOverflows(p1, spreadGrid(p1, 3, 13))).toBe(false);
    expect(gridOverflows(bed, bed.grid!)).toBe(false);
    expect(gridOverflows(bed, { ...bed.grid!, rows: 4 })).toBe(true);
  });

  it('centers the places on the bed, rows across the width', () => {
    const points = slotPositions(bed.grid!);
    expect(points).toHaveLength(15);
    expect(points[0]).toEqual({ x: -0.4, y: -2 });
    expect(points[7]).toEqual({ x: 0, y: 0 });
    expect(points[14]).toEqual({ x: 0.4, y: 2 });
  });

  it('finds the place under a point, also on a turned bed', () => {
    expect(slotAt(bed, { x: 10, y: 20 })).toBe(7);
    expect(slotAt(bed, { x: 10.4, y: 22.05 })).toBe(14);
    expect(slotAt(bed, { x: 10.2, y: 20.5 })).toBeNull();
    const turned = { ...bed, rotation: 90 };
    // Turned by 90° clockwise: the length of the bed lies along x, its first places on the right.
    expect(slotAt(turned, { x: 12, y: 19.6 })).toBe(0);
    expect(insideBed(turned, { x: 12.4, y: 20 })).toBe(true);
    expect(insideBed(turned, { x: 10, y: 22 })).toBe(false);
  });

  it('lists the places in use by the crops in place, and the free ones', () => {
    const used = slotsInUse([planting('p1', [0, 1]), planting('p2', [2], '2027-04-10')], 'b', '2027-05-01');
    expect([...used.keys()]).toEqual([0, 1]);
    expect(freeSlots(bed.grid!, used).slice(0, 3)).toEqual([2, 3, 4]);
  });

  it('gives the share of the bed (R8)', () => {
    expect(shareOfSlots(3, 15)).toBe('quarter');
    expect(shareOfSlots(5, 15)).toBe('third');
    expect(shareOfSlots(10, 15)).toBe('whole');
    expect(shareOfSlots(7, 15)).toBe('half');
  });
});

describe('places shown on a bed', () => {
  const bed = { position: { x: 2, y: 3 }, rotation: 90, width: 1.2, length: 4, grid: null };
  it('proposes the default grid until the bed is cut', () => {
    expect(gridOf(bed)).toEqual({ rows: 4, perRow: 13, rowSpacing: 30, plantSpacing: 30 });
    expect(gridOf({ ...bed, width: 100, length: 100 })).toBeNull();
  });
  it('turns a point of the bed back onto the plan', () => {
    const p = fromBed(bed, { x: 0.3, y: -1 });
    const q = toBed(bed, p);
    expect(q.x).toBeCloseTo(0.3);
    expect(q.y).toBeCloseTo(-1);
  });
  it('draws the lines between the places, and moves a plant', () => {
    expect(slotLines({ rows: 2, perRow: 3, rowSpacing: 50, plantSpacing: 100 })).toEqual([
      [0, -1.5, 0, 1.5],
      [-0.5, -0.5, 0.5, -0.5],
      [-0.5, 0.5, 0.5, 0.5],
    ]);
    expect(movedSlots([1, 4, 9], 4, 2)).toEqual([1, 2, 9]);
  });
});
